import { 
  collection, 
  doc, 
  writeBatch, 
  updateDoc, 
  deleteDoc,
  onSnapshot, 
  query, 
  orderBy,
  getDocs
} from "firebase/firestore";
import { db } from "../firebaseConfig";
import { Student } from "../types";

const COLLECTION_NAME = "students";

// Subscribe to real-time updates
export const subscribeToStudents = (callback: (students: Student[]) => void) => {
  if (!db) return () => {}; // No-op if DB not configured

  const q = query(collection(db, COLLECTION_NAME), orderBy("name"));
  return onSnapshot(q, (snapshot) => {
    const students = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student));
    callback(students);
  });
};

// Batch upload students from CSV
export const uploadBatchStudents = async (students: Student[]) => {
  if (!db) throw new Error("Database not configured");

  const batch = writeBatch(db);
  
  // Get existing students to check for duplicates and map them by email/phone
  const existingQuery = await getDocs(collection(db, COLLECTION_NAME));
  
  // Map identifier (email or phone) to the Firestore Document ID
  const existingMap = new Map<string, string>();
  
  existingQuery.docs.forEach(d => {
    const data = d.data();
    const identifier = (data.email || data.phone || "").toLowerCase();
    if (identifier) {
        existingMap.set(identifier, d.id);
    }
  });

  let addedCount = 0;
  let updatedCount = 0;

  students.forEach((student) => {
    const identifier = (student.email || student.phone || "").toLowerCase();
    
    // Check if student already exists
    if (existingMap.has(identifier)) {
        // UPDATE existing student:
        // We update their 'importBatch' so they appear in the new list group.
        const docId = existingMap.get(identifier)!;
        const docRef = doc(db, COLLECTION_NAME, docId);
        
        batch.update(docRef, {
            importBatch: student.importBatch, 
        });
        updatedCount++;
    } else {
        // CREATE new student
        const docRef = doc(collection(db, COLLECTION_NAME));
        const studentData = { ...student, id: docRef.id };
        batch.set(docRef, studentData);
        addedCount++;
    }
  });

  await batch.commit();
  return { addedCount, skippedCount: updatedCount };
};

// Update a single student
export const updateStudentInDb = async (id: string, updates: Partial<Student>) => {
  if (!db) return;
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, updates);
};

// Delete a student
export const deleteStudentFromDb = async (id: string) => {
  if (!db) return;
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
};