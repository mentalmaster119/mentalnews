import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  type QueryConstraint,
} from "firebase/firestore";
import { auth, db } from "./firebase.ts";

// Helper: Get current authenticated user ID
function getUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("UNAUTHENTICATED");
  return user.uid;
}

// Helper: Ensure user profile document exists in Firestore
export async function getOrCreateCurrentUser() {
  const user = auth.currentUser;
  if (!user) return null;

  const userDocRef = doc(db, "users", user.uid);
  const userDoc = await getDoc(userDocRef);

  const userData = {
    _id: user.uid,
    name: user.displayName || user.email?.split("@")[0] || "User",
    email: user.email || "",
    tokenIdentifier: user.uid,
  };

  if (!userDoc.exists()) {
    await setDoc(userDocRef, userData);
  }
  return userData;
}

export const firestoreDb = {
  users: {
    getCurrentUser: async () => {
      return await getOrCreateCurrentUser();
    },
    updateCurrentUser: async () => {
      return await getOrCreateCurrentUser();
    }
  },

  contents: {
    list: async (args: { status?: "inbox" | "reviewed" | "published"; category?: string }) => {
      const uid = getUserId();
      const constraints: QueryConstraint[] = [where("userId", "==", uid)];
      
      if (args.status) {
        constraints.push(where("status", "==", args.status));
      }
      if (args.category) {
        constraints.push(where("category", "==", args.category));
      }
      
      // Order by creation time descending
      constraints.push(orderBy("_creationTime", "desc"));

      const q = query(collection(db, "contents"), ...constraints);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    listAll: async (args: { status?: "inbox" | "reviewed" | "published" }) => {
      const uid = getUserId();
      const constraints: QueryConstraint[] = [where("userId", "==", uid)];
      
      if (args.status) {
        constraints.push(where("status", "==", args.status));
      }
      constraints.push(orderBy("_creationTime", "desc"));

      const q = query(collection(db, "contents"), ...constraints);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    getAllForSNS: async () => {
      const uid = getUserId();
      const q = query(
        collection(db, "contents"),
        where("userId", "==", uid),
        orderBy("_creationTime", "desc"),
        limit(100)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    getRecent: async (args: { limit?: number }) => {
      const uid = getUserId();
      const count = args.limit || 5;
      const q = query(
        collection(db, "contents"),
        where("userId", "==", uid),
        orderBy("_creationTime", "desc"),
        limit(count)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    getById: async (args: { id: string }) => {
      const docRef = doc(db, "contents", args.id);
      const d = await getDoc(docRef);
      if (!d.exists()) throw new Error("NOT_FOUND");
      return {
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      };
    },

    search: async (args: { searchQuery: string }) => {
      const uid = getUserId();
      const q = query(
        collection(db, "contents"),
        where("userId", "==", uid),
        orderBy("title"),
        where("title", ">=", args.searchQuery),
        where("title", "<=", args.searchQuery + "\uf8ff")
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    getStats: async () => {
      const uid = getUserId();
      const q = query(collection(db, "contents"), where("userId", "==", uid));
      const snapshot = await getDocs(q);
      
      let inbox = 0, reviewed = 0, published = 0;
      snapshot.docs.forEach(docSnapshot => {
        const status = docSnapshot.data().status;
        if (status === "inbox") inbox++;
        else if (status === "reviewed") reviewed++;
        else if (status === "published") published++;
      });

      return { inbox, reviewed, published, total: snapshot.size };
    },

    getDashboardChartData: async () => {
      const uid = getUserId();
      
      // Load all contents
      const contentsQuery = query(collection(db, "contents"), where("userId", "==", uid));
      const contentsSnapshot = await getDocs(contentsQuery);
      
      const allContents = contentsSnapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      })) as any[];

      const sourceCount: Record<string, number> = {};
      allContents.forEach(item => {
        sourceCount[item.sourceType] = (sourceCount[item.sourceType] ?? 0) + 1;
      });

      // Load SNS posts
      const snsQuery = query(collection(db, "snsPosts"), where("userId", "==", uid));
      const snsSnapshot = await getDocs(snsQuery);
      const snsCount: Record<string, number> = {};
      snsSnapshot.docs.forEach(d => {
        const platform = d.data().platform;
        snsCount[platform] = (snsCount[platform] ?? 0) + 1;
      });

      // Load Newsletters
      const nlQuery = query(collection(db, "newsletters"), where("userId", "==", uid));
      const nlSnapshot = await getDocs(nlQuery);
      let newsletterDraft = 0, newsletterReady = 0, newsletterSent = 0;
      nlSnapshot.docs.forEach(d => {
        const status = d.data().status;
        if (status === "draft") newsletterDraft++;
        else if (status === "ready") newsletterReady++;
        else if (status === "sent") newsletterSent++;
      });

      // Daily trend (past 30 days)
      const now = Date.now();
      const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
      const dailyMap: Record<string, number> = {};

      for (let i = 29; i >= 0; i--) {
        const d = new Date(now - i * 24 * 60 * 60 * 1000);
        const key = `${d.getMonth() + 1}/${d.getDate()}`;
        dailyMap[key] = 0;
      }

      allContents.forEach(item => {
        if (item._creationTime >= thirtyDaysAgo) {
          const d = new Date(item._creationTime);
          const key = `${d.getMonth() + 1}/${d.getDate()}`;
          if (key in dailyMap) dailyMap[key] = (dailyMap[key] ?? 0) + 1;
        }
      });

      const dailyTrend = Object.entries(dailyMap).map(([date, count]) => ({ date, count }));

      return {
        contentsByStatus: [
          { name: "수집함", value: allContents.filter(c => c.status === "inbox").length, color: "var(--color-chart-2)" },
          { name: "검토 완료", value: allContents.filter(c => c.status === "reviewed").length, color: "var(--color-chart-4)" },
          { name: "게시 완료", value: allContents.filter(c => c.status === "published").length, color: "var(--color-chart-1)" },
        ],
        sourceByType: [
          { name: "뉴스", value: sourceCount["news"] ?? 0 },
          { name: "영상", value: sourceCount["video"] ?? 0 },
          { name: "논문", value: sourceCount["paper"] ?? 0 },
          { name: "강연", value: sourceCount["lecture"] ?? 0 },
          { name: "기타", value: sourceCount["other"] ?? 0 },
        ],
        snsByPlatform: [
          { name: "Instagram", value: snsCount["instagram"] ?? 0 },
          { name: "Twitter", value: snsCount["twitter"] ?? 0 },
          { name: "LinkedIn", value: snsCount["linkedin"] ?? 0 },
          { name: "Blog", value: snsCount["blog"] ?? 0 },
        ],
        newsletter: {
          draft: newsletterDraft,
          ready: newsletterReady,
          sent: newsletterSent,
          total: nlSnapshot.size,
        },
        dailyTrend,
        totalContents: allContents.length,
        totalSnsPosts: snsSnapshot.size,
      };
    },

    getCategoryStats: async () => {
      const uid = getUserId();
      const q = query(collection(db, "contents"), where("userId", "==", uid));
      const snapshot = await getDocs(q);
      const categoryMap: Record<string, number> = {};
      
      snapshot.docs.forEach(docSnapshot => {
        const cat = docSnapshot.data().category || "기타";
        categoryMap[cat] = (categoryMap[cat] ?? 0) + 1;
      });

      return Object.entries(categoryMap)
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count);
    },

    create: async (args: {
      title: string;
      url?: string;
      sourceType: "news" | "video" | "paper" | "lecture" | "other";
      category: string;
      summary?: string;
      memo?: string;
      tags: string[];
    }) => {
      const uid = getUserId();
      const newDoc = {
        userId: uid,
        title: args.title,
        url: args.url || "",
        sourceType: args.sourceType,
        category: args.category,
        summary: args.summary || "",
        memo: args.memo || "",
        tags: args.tags,
        isFavorite: false,
        status: "inbox",
        _creationTime: Date.now(),
      };
      const docRef = await addDoc(collection(db, "contents"), newDoc);
      return docRef.id;
    },

    update: async (args: {
      id: string;
      title?: string;
      url?: string;
      sourceType?: "news" | "video" | "paper" | "lecture" | "other";
      category?: string;
      summary?: string;
      memo?: string;
      tags?: string[];
      isFavorite?: boolean;
      status?: "inbox" | "reviewed" | "published";
    }) => {
      const { id, ...updates } = args;
      const docRef = doc(db, "contents", id);
      await updateDoc(docRef, updates as any);
      return id;
    },

    remove: async (args: { id: string }) => {
      const docRef = doc(db, "contents", args.id);
      await deleteDoc(docRef);
      return args.id;
    },

    markAllReviewed: async () => {
      const uid = getUserId();
      const q = query(
        collection(db, "contents"),
        where("userId", "==", uid),
        where("status", "==", "inbox")
      );
      const snapshot = await getDocs(q);
      
      const batch = writeBatch(db);
      snapshot.docs.forEach(d => {
        batch.update(d.ref, { status: "reviewed" });
      });
      await batch.commit();

      return { count: snapshot.size };
    }
  },

  snsPosts: {
    list: async (args: { platform?: string; status?: string }) => {
      const uid = getUserId();
      const constraints: QueryConstraint[] = [where("userId", "==", uid)];
      
      if (args.platform) {
        constraints.push(where("platform", "==", args.platform));
      } else if (args.status) {
        constraints.push(where("status", "==", args.status));
      }
      constraints.push(orderBy("_creationTime", "desc"));

      const q = query(collection(db, "snsPosts"), ...constraints);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    create: async (args: {
      contentId?: string;
      platform: "instagram" | "twitter" | "linkedin" | "blog";
      tone: "inspirational" | "educational" | "casual" | "professional";
      title: string;
      body: string;
      hashtags: string[];
      status: "draft" | "ready";
      sourceTitle?: string;
    }) => {
      const uid = getUserId();
      const newPost = {
        ...args,
        userId: uid,
        _creationTime: Date.now(),
      };
      const docRef = await addDoc(collection(db, "snsPosts"), newPost);
      return docRef.id;
    },

    update: async (args: {
      id: string;
      title?: string;
      body?: string;
      hashtags?: string[];
      status?: "draft" | "ready";
    }) => {
      const { id, ...updates } = args;
      const docRef = doc(db, "snsPosts", id);
      await updateDoc(docRef, updates as any);
      return id;
    },

    remove: async (args: { id: string }) => {
      const docRef = doc(db, "snsPosts", args.id);
      await deleteDoc(docRef);
      return args.id;
    }
  },

  newsletters: {
    listNewsletters: async (args: { status?: "draft" | "ready" | "sent" }) => {
      const uid = getUserId();
      const constraints: QueryConstraint[] = [where("userId", "==", uid)];
      if (args.status) {
        constraints.push(where("status", "==", args.status));
      }
      constraints.push(orderBy("_creationTime", "desc"));

      const q = query(collection(db, "newsletters"), ...constraints);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    createNewsletter: async (args: {
      title: string;
      subject: string;
      body: string;
      targetAudience: "athletes" | "coaches" | "parents" | "all";
      contentIds: string[];
      status: "draft" | "ready" | "sent";
    }) => {
      const uid = getUserId();
      const newNL = {
        ...args,
        userId: uid,
        _creationTime: Date.now(),
      };
      const docRef = await addDoc(collection(db, "newsletters"), newNL);
      return docRef.id;
    },

    updateNewsletter: async (args: {
      id: string;
      title?: string;
      subject?: string;
      body?: string;
      targetAudience?: "athletes" | "coaches" | "parents" | "all";
      contentIds?: string[];
      status?: "draft" | "ready" | "sent";
      sentAt?: string;
    }) => {
      const { id, ...updates } = args;
      const docRef = doc(db, "newsletters", id);
      await updateDoc(docRef, updates as any);
      return id;
    },

    deleteNewsletter: async (args: { id: string }) => {
      const docRef = doc(db, "newsletters", args.id);
      await deleteDoc(docRef);
      return args.id;
    },

    listSubscribers: async (args: { audience?: "athletes" | "coaches" | "parents" | "all" }) => {
      const uid = getUserId();
      const constraints: QueryConstraint[] = [where("userId", "==", uid)];
      if (args.audience) {
        constraints.push(where("audience", "==", args.audience));
      }
      constraints.push(orderBy("_creationTime", "desc"));

      const q = query(collection(db, "subscribers"), ...constraints);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    addSubscriber: async (args: {
      email: string;
      name?: string;
      audience: "athletes" | "coaches" | "parents" | "all";
    }) => {
      const uid = getUserId();
      
      // Check uniqueness
      const checkQ = query(
        collection(db, "subscribers"),
        where("userId", "==", uid),
        where("email", "==", args.email)
      );
      const checkSnapshot = await getDocs(checkQ);
      if (!checkSnapshot.empty) {
        throw new Error("CONFLICT");
      }

      const newSub = {
        ...args,
        userId: uid,
        isActive: true,
        _creationTime: Date.now(),
      };
      const docRef = await addDoc(collection(db, "subscribers"), newSub);
      return docRef.id;
    },

    removeSubscriber: async (args: { id: string }) => {
      const docRef = doc(db, "subscribers", args.id);
      await deleteDoc(docRef);
      return args.id;
    },

    toggleSubscriber: async (args: { id: string }) => {
      const docRef = doc(db, "subscribers", args.id);
      const d = await getDoc(docRef);
      if (!d.exists()) throw new Error("NOT_FOUND");
      await updateDoc(docRef, { isActive: !d.data().isActive });
      return args.id;
    },

    getStats: async () => {
      const uid = getUserId();
      
      const subQ = query(collection(db, "subscribers"), where("userId", "==", uid));
      const subSnapshot = await getDocs(subQ);
      
      const nlQ = query(collection(db, "newsletters"), where("userId", "==", uid));
      const nlSnapshot = await getDocs(nlQ);
      
      const activeCount = subSnapshot.docs.filter(d => d.data().isActive).length;
      const sentCount = nlSnapshot.docs.filter(d => d.data().status === "sent").length;

      return {
        totalSubscribers: subSnapshot.size,
        activeSubscribers: activeCount,
        totalNewsletters: nlSnapshot.size,
        sentNewsletters: sentCount,
      };
    }
  },

  calendar: {
    listByMonth: async (args: { yearMonth: string }) => {
      const uid = getUserId();
      const start = `${args.yearMonth}-01`;
      const end = `${args.yearMonth}-31`;
      const q = query(
        collection(db, "calendarEvents"),
        where("userId", "==", uid),
        orderBy("date", "asc"),
        where("date", ">=", start),
        where("date", "<=", end)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      }));
    },

    createEvent: async (args: {
      title: string;
      date: string;
      type: "sns" | "newsletter" | "collect" | "custom";
      platform?: string;
      status: "planned" | "done";
      note?: string;
      refId?: string;
    }) => {
      const uid = getUserId();
      const newEvent = {
        ...args,
        userId: uid,
        _creationTime: Date.now(),
      };
      const docRef = await addDoc(collection(db, "calendarEvents"), newEvent);
      return docRef.id;
    },

    updateEvent: async (args: {
      id: string;
      title?: string;
      date?: string;
      status?: "planned" | "done";
      note?: string;
    }) => {
      const { id, ...updates } = args;
      const docRef = doc(db, "calendarEvents", id);
      await updateDoc(docRef, updates as any);
      return id;
    },

    deleteEvent: async (args: { id: string }) => {
      const docRef = doc(db, "calendarEvents", args.id);
      await deleteDoc(docRef);
      return args.id;
    }
  },

  settings: {
    getSettings: async () => {
      const uid = getUserId();
      const q = query(collection(db, "settings"), where("userId", "==", uid), limit(1));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      const d = snapshot.docs[0];
      return {
        _id: d.id,
        _creationTime: d.data()._creationTime || Date.now(),
        ...d.data()
      };
    },

    updateSettings: async (args: { consultUrl?: string; consultLabel?: string }) => {
      const uid = getUserId();
      const q = query(collection(db, "settings"), where("userId", "==", uid), limit(1));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        const newSettings = {
          userId: uid,
          ...args,
          _creationTime: Date.now(),
        };
        await addDoc(collection(db, "settings"), newSettings);
      } else {
        const d = snapshot.docs[0];
        await updateDoc(d.ref, args as any);
      }
    }
  }
};
