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

  if (!user) return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" />
    <ScrollView contentContainerStyle={styles.authContainer} keyboardShouldPersistTaps="handled">
      <Text style={styles.logo}>RAFIK <Text style={styles.logoBlue}>SHORTS</Text></Text>
      <Text style={styles.heading}>{authMode === "signup" ? "নতুন অ্যাকাউন্ট খুলুন" : "লগইন করুন"}</Text>
      {authMode === "signup" && <TextInput value={displayName} onChangeText={setDisplayName} placeholder="আপনার নাম" placeholderTextColor="#778199" style={styles.input} />}
      <TextInput value={email} onChangeText={setEmail} placeholder="ইমেইল" placeholderTextColor="#778199" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
      <TextInput value={password} onChangeText={setPassword} placeholder="পাসওয়ার্ড (৬+ অক্ষর)" placeholderTextColor="#778199" style={styles.input} secureTextEntry />
      <TouchableOpacity disabled={authBusy} style={styles.primaryButton} onPress={submitAuth}>{authBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{authMode === "signup" ? "অ্যাকাউন্ট তৈরি" : "লগইন"}</Text>}</TouchableOpacity>
      <TouchableOpacity style={styles.modeButton} onPress={() => setAuthMode(authMode === "signup" ? "login" : "signup")}><Text style={styles.modeText}>{authMode === "signup" ? "আগে অ্যাকাউন্ট আছে? লগইন" : "নতুন অ্যাকাউন্ট খুলুন"}</Text></TouchableOpacity>
    </ScrollView></SafeAreaView>;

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
  safe:{flex:1,backgroundColor:"#080B14"}, center:{flex:1,alignItems:"center",justifyContent:"center"},
  authContainer:{flexGrow:1,justifyContent:"center",padding:22}, header:{height:58,paddingHorizontal:18,flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderBottomWidth:1,borderBottomColor:"#1B2335"},
  brand:{color:"#fff",fontSize:19,fontWeight:"900",letterSpacing:1.2}, logo:{color:"#fff",fontSize:25,fontWeight:"900",marginBottom:24},logoBlue:{color:"#28A7FF"},
  lang:{backgroundColor:"#17243A",paddingHorizontal:13,paddingVertical:7,borderRadius:16},langText:{color:"#D9ECFF",fontWeight:"700"},
  content:{padding:18,paddingBottom:30,flexGrow:1},heading:{color:"#fff",fontSize:22,fontWeight:"800",marginBottom:14},
  videoCard:{backgroundColor:"#111827",borderRadius:16,padding:12,marginBottom:16,borderWidth:1,borderColor:"#202D43"},
  video:{height:360,width:"100%",backgroundColor:"#05070B",borderRadius:12},creator:{color:"#fff",fontWeight:"800",fontSize:15,marginTop:10},
  caption:{color:"#C5CDDA",marginTop:5,lineHeight:21},actions:{flexDirection:"row",justifyContent:"space-between",marginTop:14,paddingTop:10,borderTopWidth:1,borderTopColor:"#263249"},
  actionText:{color:"#D7E5F5",fontWeight:"700",paddingVertical:5},note:{color:"#9BA9BD",lineHeight:21,marginTop:8},
  input:{color:"#fff",backgroundColor:"#141E30",borderWidth:1,borderColor:"#2A3A55",borderRadius:12,padding:14,marginTop:10},
  primaryButton:{backgroundColor:"#168BE0",padding:15,borderRadius:13,alignItems:"center",marginTop:16},primaryText:{color:"#fff",fontWeight:"800",fontSize:15},
  modeButton:{padding:14,alignItems:"center",marginTop:10},modeText:{color:"#55B8FF",fontWeight:"700"},smallText:{color:"#B7C9DD",marginTop:12},
  warning:{color:"#EBCB88",backgroundColor:"#2A2419",padding:12,borderRadius:10,marginTop:16,lineHeight:20},
  bottomNav:{height:66,borderTopWidth:1,borderTopColor:"#1B2335",backgroundColor:"#0D1320",flexDirection:"row",justifyContent:"space-around",alignItems:"center"},
  navItem:{alignItems:"center",minWidth:55},navText:{color:"#8794A9",fontSize:22,fontWeight:"700"},navLabel:{color:"#8794A9",fontSize:10,marginTop:2},navActive:{color:"#35AFFF"},
  avatar:{width:82,height:82,borderRadius:41,backgroundColor:"#168BE0",alignItems:"center",justifyContent:"center",alignSelf:"center",marginTop:28},
  avatarText:{color:"#fff",fontSize:34,fontWeight:"900"},profileName:{color:"#fff",fontSize:20,fontWeight:"800",textAlign:"center",marginTop:14},
  listItem:{backgroundColor:"#111827",padding:12,borderRadius:12,marginTop:10},message:{alignSelf:"flex-start",backgroundColor:"#17243A",padding:12,borderRadius:12,marginTop:8,maxWidth:"85%"},
  myMessage:{alignSelf:"flex-end",backgroundColor:"#164B76"},modal:{position:"absolute",top:0,left:0,right:0,bottom:0,backgroundColor:"#000B",justifyContent:"flex-end"},
  modalPanel:{height:"72%",backgroundColor:"#0D1320",padding:16,borderTopLeftRadius:20,borderTopRightRadius:20},modalHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  commentList:{flex:1}
});
