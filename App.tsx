import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, TouchableOpacity, View
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import { User, createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateProfile } from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot,
  orderBy, query, serverTimestamp, setDoc, where
} from "firebase/firestore";
import { auth, db, firebaseConfigured } from "./firebase";
import { cloudinaryReady, uploadVideo } from "./cloudinary";

type Tab = "Home" | "Explore" | "Upload" | "Inbox" | "Profile";
type VideoPost = { id: string; ownerUid: string; ownerName: string; caption: string; videoUrl: string };
type Comment = { id: string; uid: string; displayName: string; text: string };
type ChatMessage = { id: string; senderUid: string; text: string };

function VideoCard({ item, user, liked, onLike, onComment, onFollow }: {
  item: VideoPost; user: User; liked: boolean; onLike: () => void;
  onComment: () => void; onFollow: () => void;
}) {
  const player = useVideoPlayer(item.videoUrl, p => { p.loop = true; p.play(); });
  return <View style={styles.videoCard}>
    <VideoView player={player} style={styles.video} contentFit="contain" nativeControls />
    <Text style={styles.creator}>@{item.ownerName || "Creator"}</Text>
    <Text style={styles.caption}>{item.caption}</Text>
    <View style={styles.actions}>
      <TouchableOpacity onPress={onLike}><Text style={styles.actionText}>{liked ? "♥ পছন্দ হয়েছে" : "♡ লাইক"}</Text></TouchableOpacity>
      <TouchableOpacity onPress={onComment}><Text style={styles.actionText}>মন্তব্য</Text></TouchableOpacity>
      {item.ownerUid !== user.uid && <TouchableOpacity onPress={onFollow}><Text style={styles.actionText}>ফলো</Text></TouchableOpacity>}
    </View>
  </View>;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("Home");
  const [videos, setVideos] = useState<VideoPost[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [queryText, setQueryText] = useState("");
  const [caption, setCaption] = useState("");
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [commentsVideo, setCommentsVideo] = useState<VideoPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [chatId, setChatId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [recipientUid, setRecipientUid] = useState("");
  const [messageText, setMessageText] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [bangla, setBangla] = useState(true);

  useEffect(() => onAuthStateChanged(auth, next => { setUser(next); setAuthReady(true); }), []);

  useEffect(() => {
    if (!user) { setVideos([]); return; }
    const q = query(collection(db, "videos"), orderBy("createdAt", "desc"), limit(40));
    return onSnapshot(q, snap => setVideos(snap.docs.map(d => ({ id: d.id, ...d.data() } as VideoPost))),
      err => Alert.alert("ফিড সমস্যা", err.message));
  }, [user]);

  useEffect(() => {
    if (!user || videos.length === 0) { setLikedIds([]); return; }
    let active = true;
    Promise.all(videos.map(v => getDoc(doc(db, "videos", v.id, "likes", user.uid))))
      .then(results => { if (active) setLikedIds(videos.filter((_, i) => results[i].exists()).map(v => v.id)); })
      .catch(() => {});
    return () => { active = false; };
  }, [user, videos]);

  useEffect(() => {
    if (!commentsVideo) { setComments([]); return; }
    const q = query(collection(db, "videos", commentsVideo.id, "comments"), orderBy("createdAt", "asc"));
    return onSnapshot(q, snap => setComments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Comment))));
  }, [commentsVideo]);

  useEffect(() => {
    if (!chatId) { setChatMessages([]); return; }
    const q = query(collection(db, "conversations", chatId, "messages"), orderBy("createdAt", "asc"), limit(100));
    return onSnapshot(q, snap => setChatMessages(snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage))));
  }, [chatId]);

  const submitAuth = async () => {
    if (!firebaseConfigured || !email.trim() || password.length < 6 || (authMode === "signup" && !displayName.trim())) {
      Alert.alert("তথ্য প্রয়োজন", "সঠিক ইমেইল, কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড এবং নতুন অ্যাকাউন্টে নাম দিন।"); return;
    }
    setAuthBusy(true);
    try {
      if (authMode === "signup") {
        const c = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(c.user, { displayName: displayName.trim() });
        await setDoc(doc(db, "users", c.user.uid), {
          uid: c.user.uid, displayName: displayName.trim(), email: email.trim().toLowerCase(),
          createdAt: serverTimestamp(), creatorLevel: 1
        });
        await setDoc(doc(db, "publicProfiles", c.user.uid), { uid: c.user.uid, displayName: displayName.trim() });
      } else await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e: any) {
      Alert.alert("অ্যাকাউন্ট সমস্যা", e?.code === "auth/email-already-in-use" ? "এই ইমেইলে অ্যাকাউন্ট আছে। লগইন করুন।" :
        e?.code === "auth/invalid-credential" ? "ইমেইল বা পাসওয়ার্ড ভুল।" : (e?.message || "আবার চেষ্টা করুন।"));
    } finally { setAuthBusy(false); }
  };

  const chooseVideo = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert("অনুমতি প্রয়োজন", "Gallery permission দিন।"); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"], allowsEditing: false, quality: 1 });
    if (!result.canceled && result.assets[0]) setVideoUri(result.assets[0].uri);
  };

  const publishVideo = async () => {
    if (!user || !videoUri) { Alert.alert("ভিডিও নির্বাচন করুন", "প্রথমে Gallery থেকে ভিডিও বাছুন।"); return; }
    if (!cloudinaryReady) { Alert.alert("স্টোরেজ সেটআপ বাকি", "Cloudinary account-এর cloud name ও unsigned preset cloudinary.ts ফাইলে বসাতে হবে।"); return; }
    if (caption.length > 300) { Alert.alert("ক্যাপশন বেশি বড়", "ক্যাপশন ৩০০ অক্ষরের মধ্যে রাখুন।"); return; }
    setUploadBusy(true);
    try {
      const videoUrl = await uploadVideo(videoUri);
      await addDoc(collection(db, "videos"), {
        ownerUid: user.uid, ownerName: user.displayName || user.email || "Creator",
        caption: caption.trim(), videoUrl, createdAt: serverTimestamp()
      });
      setVideoUri(null); setCaption(""); setTab("Home");
      Alert.alert("প্রকাশ হয়েছে", "আপনার ভিডিও ফিডে যোগ হয়েছে।");
    } catch (e: any) { Alert.alert("আপলোড ব্যর্থ", e?.message || "আবার চেষ্টা করুন।"); }
    finally { setUploadBusy(false); }
  };

  const toggleLike = async (item: VideoPost) => {
    if (!user) return;
    const ref = doc(db, "videos", item.id, "likes", user.uid);
    try {
      if (likedIds.includes(item.id)) { await deleteDoc(ref); setLikedIds(s => s.filter(x => x !== item.id)); }
      else { await setDoc(ref, { uid: user.uid, createdAt: serverTimestamp() }); setLikedIds(s => [...s, item.id]); }
    } catch (e: any) { Alert.alert("লাইক হয়নি", e?.message || "আবার চেষ্টা করুন।"); }
  };

  const followCreator = async (item: VideoPost) => {
    if (!user || item.ownerUid === user.uid) return;
    const id = user.uid + "_" + item.ownerUid;
    const ref = doc(db, "follows", id);
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) { await deleteDoc(ref); Alert.alert("ফলো", "আনফলো করা হয়েছে।"); }
      else { await setDoc(ref, { followerUid: user.uid, followingUid: item.ownerUid, createdAt: serverTimestamp() }); Alert.alert("ফলো", "ক্রিয়েটরকে ফলো করা হয়েছে।"); }
    } catch (e: any) { Alert.alert("ফলো হয়নি", e?.message || "আবার চেষ্টা করুন।"); }
  };

  const sendComment = async () => {
    if (!user || !commentsVideo || !commentText.trim()) return;
    try {
      await addDoc(collection(db, "videos", commentsVideo.id, "comments"), {
        uid: user.uid, displayName: user.displayName || "User", text: commentText.trim().slice(0, 500), createdAt: serverTimestamp()
      });
      setCommentText("");
    } catch (e: any) { Alert.alert("মন্তব্য হয়নি", e?.message || "আবার চেষ্টা করুন।"); }
  };

  const startChat = async () => {
    if (!user || !recipientUid.trim()) return;
    setChatBusy(true);
    try {
      const target = recipientUid.trim();
      if (target === user.uid) { Alert.alert("নিজেকে মেসেজ করা যাবে না", "অন্য ব্যবহারকারীর UID দিন।"); return; }
      const profile = await getDoc(doc(db, "publicProfiles", target));
      if (!profile.exists()) { Alert.alert("ব্যবহারকারী পাওয়া যায়নি", "এই UID-তে Rafik Shorts অ্যাকাউন্ট নেই।"); return; }
      const id = [user.uid, target].sort().join("_");
      await setDoc(doc(db, "conversations", id), { memberUids: [user.uid, target], updatedAt: serverTimestamp() }, { merge: true });
      setChatId(id);
    } catch (e: any) { Alert.alert("চ্যাট চালু হয়নি", e?.message || "আবার চেষ্টা করুন।"); }
    finally { setChatBusy(false); }
  };

  const sendMessage = async () => {
    if (!user || !chatId || !messageText.trim()) return;
    try {
      await addDoc(collection(db, "conversations", chatId, "messages"), {
        senderUid: user.uid, text: messageText.trim().slice(0, 2000), createdAt: serverTimestamp()
      });
      await setDoc(doc(db, "conversations", chatId), { updatedAt: serverTimestamp() }, { merge: true });
      setMessageText("");
    } catch (e: any) { Alert.alert("মেসেজ পাঠানো যায়নি", e?.message || "আবার চেষ্টা করুন।"); }
  };

  if (!authReady) return <SafeAreaView style={styles.safe}><View style={styles.center}><ActivityIndicator color="#35AFFF" /><Text style={styles.note}>অ্যাকাউন্ট যাচাই হচ্ছে...</Text></View></SafeAreaView>;

  if (!user) return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="light-content" backgroundColor="#080B14" />
    <ScrollView contentContainerStyle={styles.authContainer} keyboardShouldPersistTaps="handled">
      <View style={styles.authBrand}>
        <View style={styles.authMark}><Text style={styles.authMarkText}>RS</Text></View>
        <Text style={styles.logo}>RAFIK <Text style={styles.logoBlue}>SHORTS</Text></Text>
        <Text style={styles.authTagline}>ছোট ভিডিও, বড় কমিউনিটি</Text>
      </View>
      <View style={styles.authCard}>
        <Text style={styles.authEyebrow}>{authMode === "signup" ? "JOIN THE COMMUNITY" : "WELCOME BACK"}</Text>
        <Text style={styles.authTitle}>{authMode === "signup" ? "নতুন অ্যাকাউন্ট খুলুন" : "আবার স্বাগতম"}</Text>
        <Text style={styles.authSubtitle}>{authMode === "signup" ? "আপনার অ্যাকাউন্ট তৈরি করে ভিডিও কমিউনিটিতে যোগ দিন।" : "আপনার অ্যাকাউন্টে প্রবেশ করতে তথ্য দিন।"}</Text>
        {authMode === "signup" && <>
          <Text style={styles.fieldLabel}>আপনার নাম</Text>
          <TextInput value={displayName} onChangeText={setDisplayName} placeholder="যে নামে পরিচিত হতে চান" placeholderTextColor="#7F8DA5" style={styles.input} />
        </>}
        <Text style={styles.fieldLabel}>ইমেইল ঠিকানা</Text>
        <TextInput value={email} onChangeText={setEmail} placeholder="name@example.com" placeholderTextColor="#7F8DA5" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
        <Text style={styles.fieldLabel}>পাসওয়ার্ড</Text>
        <TextInput value={password} onChangeText={setPassword} placeholder="কমপক্ষে ৬ অক্ষর" placeholderTextColor="#7F8DA5" style={styles.input} secureTextEntry />
        <TouchableOpacity disabled={authBusy} style={[styles.primaryButton, authBusy && styles.buttonDisabled]} onPress={submitAuth}>
          {authBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{authMode === "signup" ? "অ্যাকাউন্ট তৈরি করুন  →" : "লগইন করুন  →"}</Text>}
        </TouchableOpacity>
        <View style={styles.authSwitch}>
          <Text style={styles.authSwitchText}>{authMode === "signup" ? "আগে থেকেই অ্যাকাউন্ট আছে?" : "নতুন Rafik Shorts ব্যবহারকারী?"}</Text>
          <TouchableOpacity onPress={() => setAuthMode(authMode === "signup" ? "login" : "signup")}>
            <Text style={styles.modeText}>{authMode === "signup" ? " লগইন" : " অ্যাকাউন্ট খুলুন"}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.authFooter}>নিরাপদে যুক্ত থাকুন · আপনার কমিউনিটি, আপনার ভিডিও</Text>
    </ScrollView>
  </SafeAreaView>;

  const nav: Tab[] = ["Home", "Explore", "Upload", "Inbox", "Profile"];
  const visibleVideos = videos.filter(v => (v.caption || "").toLowerCase().includes(queryText.toLowerCase()) || (v.ownerName || "").toLowerCase().includes(queryText.toLowerCase()));

  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="light-content" backgroundColor="#080B14" />
    <View style={styles.header}><Text style={styles.brand}>RAFIK <Text style={styles.logoBlue}>SHORTS</Text></Text>
      <TouchableOpacity onPress={() => setBangla(!bangla)} style={styles.lang}><Text style={styles.langText}>{bangla ? "বাংলা" : "EN"}</Text></TouchableOpacity></View>

    {tab === "Home" && <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.heading}>{bangla ? "আপনার জন্য" : "For You"}</Text>
      {visibleVideos.length ? visibleVideos.map(item => <VideoCard key={item.id} item={item} user={user}
        liked={likedIds.includes(item.id)} onLike={() => toggleLike(item)} onComment={() => setCommentsVideo(item)} onFollow={() => followCreator(item)} />)
        : <Text style={styles.note}>এখনো কোনো ভিডিও নেই। প্রথম ভিডিওটি আপলোড করুন।</Text>}
    </ScrollView>}

    {tab === "Explore" && <ScrollView contentContainerStyle={styles.content}><Text style={styles.heading}>Explore</Text>
      <TextInput value={queryText} onChangeText={setQueryText} placeholder="ভিডিও বা ক্রিয়েটর খুঁজুন" placeholderTextColor="#778199" style={styles.input} />
      {visibleVideos.map(item => <TouchableOpacity key={item.id} onPress={() => setTab("Home")} style={styles.listItem}><Text style={styles.creator}>{item.ownerName}</Text><Text style={styles.caption}>{item.caption}</Text></TouchableOpacity>)}
    </ScrollView>}

    {tab === "Upload" && <ScrollView contentContainerStyle={styles.content}><Text style={styles.heading}>ভিডিও আপলোড</Text>
      <Text style={styles.note}>Gallery থেকে ভিডিও বাছুন, ক্যাপশন লিখুন, তারপর প্রকাশ করুন।</Text>
      <TouchableOpacity style={styles.primaryButton} onPress={chooseVideo}><Text style={styles.primaryText}>＋ ভিডিও নির্বাচন করুন</Text></TouchableOpacity>
      {videoUri && <Text style={styles.smallText}>নির্বাচিত: {videoUri.split("/").pop()}</Text>}
      <TextInput value={caption} onChangeText={setCaption} placeholder="ভিডিওর ক্যাপশন (সর্বোচ্চ ৩০০ অক্ষর)" placeholderTextColor="#778199" style={styles.input} multiline />
      <TouchableOpacity disabled={uploadBusy || !videoUri} style={styles.primaryButton} onPress={publishVideo}>{uploadBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>ভিডিও প্রকাশ করুন</Text>}</TouchableOpacity>
      {!cloudinaryReady && <Text style={styles.warning}>ভিডিও স্টোরেজের Cloudinary cloud name ও unsigned preset সেট করা বাকি।</Text>}
    </ScrollView>}

    {tab === "Inbox" && <ScrollView contentContainerStyle={styles.content}><Text style={styles.heading}>Inbox · ব্যক্তিগত মেসেজ</Text>
      {!chatId ? <>
        <Text style={styles.note}>যাকে মেসেজ পাঠাবেন, তার Rafik Shorts User ID লিখুন।</Text>
        <TextInput value={recipientUid} onChangeText={setRecipientUid} placeholder="প্রাপকের User ID" placeholderTextColor="#778199" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
        <TouchableOpacity style={styles.primaryButton} onPress={startChat} disabled={chatBusy}>{chatBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>চ্যাট খুলুন</Text>}</TouchableOpacity>
      </> : <>
        <TouchableOpacity onPress={() => setChatId(null)}><Text style={styles.modeText}>← অন্য চ্যাট</Text></TouchableOpacity>
        {chatMessages.map(m => <View key={m.id} style={[styles.message, m.senderUid === user.uid && styles.myMessage]}><Text style={styles.caption}>{m.text}</Text></View>)}
        <TextInput value={messageText} onChangeText={setMessageText} placeholder="মেসেজ লিখুন" placeholderTextColor="#778199" style={styles.input} multiline />
        <TouchableOpacity style={styles.primaryButton} onPress={sendMessage}><Text style={styles.primaryText}>মেসেজ পাঠান</Text></TouchableOpacity>
      </>}
    </ScrollView>}

    {tab === "Profile" && <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{(user.displayName || user.email || "R").charAt(0).toUpperCase()}</Text></View>
      <Text style={styles.profileName}>{user.displayName || "Rafik Shorts User"}</Text><Text style={styles.note}>{user.email}</Text><Text selectable style={styles.note}>User ID: {user.uid}</Text>
      <Text style={styles.note}>আপনার প্রকাশিত ভিডিও: {videos.filter(v => v.ownerUid === user.uid).length}</Text>
      <TouchableOpacity style={styles.modeButton} onPress={() => signOut(auth)}><Text style={styles.modeText}>লগআউট</Text></TouchableOpacity>
    </ScrollView>}

    <View style={styles.bottomNav}>{nav.map(item => <TouchableOpacity key={item} onPress={() => { setTab(item); if (item !== "Inbox") setChatId(null); }} style={styles.navItem}>
      <Text style={[styles.navText, tab === item && styles.navActive]}>{item === "Home" ? "⌂" : item === "Explore" ? "⌕" : item === "Upload" ? "＋" : item === "Inbox" ? "✉" : "◉"}</Text>
      <Text style={[styles.navLabel, tab === item && styles.navActive]}>{item}</Text>
    </TouchableOpacity>)}</View>

    {commentsVideo && <View style={styles.modal}><View style={styles.modalPanel}><View style={styles.modalHeader}>
      <Text style={styles.heading}>মন্তব্য</Text><TouchableOpacity onPress={() => setCommentsVideo(null)}><Text style={styles.modeText}>বন্ধ</Text></TouchableOpacity></View>
      <ScrollView style={styles.commentList}>{comments.map(c => <View key={c.id} style={styles.listItem}><Text style={styles.creator}>{c.displayName}</Text><Text style={styles.caption}>{c.text}</Text></View>)}</ScrollView>
      <TextInput value={commentText} onChangeText={setCommentText} placeholder="মন্তব্য লিখুন" placeholderTextColor="#778199" style={styles.input} />
      <TouchableOpacity style={styles.primaryButton} onPress={sendComment}><Text style={styles.primaryText}>মন্তব্য পাঠান</Text></TouchableOpacity>
    </View></View>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#080B14"},
  center:{flex:1,alignItems:"center",justifyContent:"center"},
  authContainer:{flexGrow:1,justifyContent:"center",paddingHorizontal:22,paddingVertical:36,backgroundColor:"#080B14"},
  authBrand:{alignItems:"center",marginBottom:28},
  authMark:{width:64,height:64,borderRadius:21,backgroundColor:"#147FD0",alignItems:"center",justifyContent:"center",marginBottom:14,borderWidth:1,borderColor:"#4AB7FF"},
  authMarkText:{color:"#fff",fontSize:22,fontWeight:"900",letterSpacing:1},
  logo:{color:"#fff",fontSize:25,fontWeight:"900",letterSpacing:1.5,marginBottom:4},
  logoBlue:{color:"#36B4FF"},
  authTagline:{color:"#8FA4BE",fontSize:13,letterSpacing:0.4},
  authCard:{backgroundColor:"#101A2A",borderWidth:1,borderColor:"#263B56",borderRadius:24,padding:22,shadowColor:"#000",shadowOpacity:0.28,shadowRadius:18,elevation:8},
  authEyebrow:{color:"#42B7FF",fontSize:10,fontWeight:"900",letterSpacing:2,marginBottom:10},
  authTitle:{color:"#fff",fontSize:25,fontWeight:"900",marginBottom:7},
  authSubtitle:{color:"#91A2B9",fontSize:13,lineHeight:20,marginBottom:16},
  fieldLabel:{color:"#D8E5F4",fontSize:12,fontWeight:"700",marginTop:13,marginBottom:0},
  authFooter:{color:"#687B94",fontSize:11,textAlign:"center",marginTop:22,letterSpacing:0.2},
  authSwitch:{flexDirection:"row",justifyContent:"center",alignItems:"center",flexWrap:"wrap",marginTop:18},
  authSwitchText:{color:"#93A5BB",fontSize:12},
  header:{height:60,paddingHorizontal:18,flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderBottomWidth:1,borderBottomColor:"#1B2B41",backgroundColor:"#0C1422"},
  brand:{color:"#fff",fontSize:19,fontWeight:"900",letterSpacing:1.4},
  lang:{backgroundColor:"#172B43",paddingHorizontal:14,paddingVertical:8,borderRadius:18,borderWidth:1,borderColor:"#294663"},
  langText:{color:"#D9ECFF",fontWeight:"800",fontSize:12},
  content:{padding:18,paddingBottom:34,flexGrow:1},
  heading:{color:"#fff",fontSize:23,fontWeight:"900",marginBottom:15,letterSpacing:0.1},
  videoCard:{backgroundColor:"#111D2D",borderRadius:20,padding:12,marginBottom:18,borderWidth:1,borderColor:"#263B54",elevation:3},
  video:{height:390,width:"100%",backgroundColor:"#05070B",borderRadius:15,overflow:"hidden"},
  creator:{color:"#F4F8FF",fontWeight:"800",fontSize:15,marginTop:12},
  caption:{color:"#C5D2E2",marginTop:6,lineHeight:22,fontSize:13},
  actions:{flexDirection:"row",justifyContent:"space-between",marginTop:15,paddingTop:12,borderTopWidth:1,borderTopColor:"#293A50"},
  actionText:{color:"#D9E9F8",fontWeight:"800",paddingVertical:6,fontSize:13},
  note:{color:"#9BAEC4",lineHeight:21,marginTop:9,fontSize:13},
  input:{color:"#fff",backgroundColor:"#0B1422",borderWidth:1,borderColor:"#30445F",borderRadius:13,paddingHorizontal:14,paddingVertical:14,marginTop:8,fontSize:14},
  primaryButton:{backgroundColor:"#168FE5",paddingVertical:16,paddingHorizontal:16,borderRadius:14,alignItems:"center",justifyContent:"center",marginTop:20,minHeight:52},
  buttonDisabled:{opacity:0.65},
  primaryText:{color:"#fff",fontWeight:"900",fontSize:14,letterSpacing:0.2},
  modeButton:{padding:14,alignItems:"center",marginTop:10},
  modeText:{color:"#51B9FF",fontWeight:"800",fontSize:13},
  smallText:{color:"#B7C9DD",marginTop:12,fontSize:12},
  warning:{color:"#F0D39B",backgroundColor:"#2A2419",padding:13,borderRadius:12,marginTop:16,lineHeight:20,borderWidth:1,borderColor:"#54452A"},
  bottomNav:{height:72,borderTopWidth:1,borderTopColor:"#20324A",backgroundColor:"#0C1422",flexDirection:"row",justifyContent:"space-around",alignItems:"center",paddingBottom:5},
  navItem:{alignItems:"center",justifyContent:"center",minWidth:58,paddingVertical:5},
  navText:{color:"#879BB4",fontSize:23,fontWeight:"800"},
  navLabel:{color:"#879BB4",fontSize:10,marginTop:3,fontWeight:"700"},
  navActive:{color:"#40B6FF"},
  avatar:{width:88,height:88,borderRadius:44,backgroundColor:"#168BE0",alignItems:"center",justifyContent:"center",alignSelf:"center",marginTop:30,borderWidth:3,borderColor:"#4AB7FF"},
  avatarText:{color:"#fff",fontSize:34,fontWeight:"900"},
  profileName:{color:"#fff",fontSize:21,fontWeight:"900",textAlign:"center",marginTop:15},
  listItem:{backgroundColor:"#111D2D",padding:15,borderRadius:15,marginTop:11,borderWidth:1,borderColor:"#263B54"},
  message:{alignSelf:"flex-start",backgroundColor:"#172A42",padding:13,borderRadius:15,marginTop:9,maxWidth:"85%",borderWidth:1,borderColor:"#29435F"},
  myMessage:{alignSelf:"flex-end",backgroundColor:"#124D78",borderColor:"#2479AE"},
  modal:{position:"absolute",top:0,left:0,right:0,bottom:0,backgroundColor:"#000C",justifyContent:"flex-end"},
  modalPanel:{height:"74%",backgroundColor:"#0D1726",padding:18,borderTopLeftRadius:24,borderTopRightRadius:24,borderWidth:1,borderColor:"#2A405A"},
  modalHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  commentList:{flex:1}
});
