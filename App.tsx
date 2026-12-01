import React, { useState } from "react";
import {
  Alert, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, TouchableOpacity, View
} from "react-native";
import * as ImagePicker from "expo-image-picker";

type Tab = "Home" | "Explore" | "Upload" | "Inbox" | "Profile";

const demoVideos = [
  { id: "1", creator: "@rafik_creator", caption: "Rafik Shorts-এ স্বাগতম। আপনার ছোট ভিডিও শেয়ার করুন।", likes: "1.2K", tag: "বাংলা ভিডিও" },
  { id: "2", creator: "@shorts_star", caption: "নতুন ক্রিয়েটরদের জন্য একটি ডেমো ভিডিও কার্ড।", likes: "856", tag: "Trending" },
  { id: "3", creator: "@bd_fun", caption: "আপনার প্রতিভা সবার সঙ্গে ভাগ করে নিন।", likes: "2.4K", tag: "For You" }
];

export default function App() {
  const [tab, setTab] = useState<Tab>("Home");
  const [liked, setLiked] = useState<string[]>([]);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [bangla, setBangla] = useState(true);

  const chooseVideo = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "ভিডিও বাছাই করতে Gallery permission দিন।");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsEditing: false,
      quality: 1
    });
    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
      Alert.alert("ভিডিও নির্বাচন হয়েছে", "এটি এখন শুধু আপনার ফোনে নির্বাচিত আছে। সার্ভারে আপলোড এখনো যুক্ত হয়নি।");
    }
  };

  const toggleLike = (id: string) => {
    setLiked(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  };

  const nav: Tab[] = ["Home", "Explore", "Upload", "Inbox", "Profile"];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#080B14" />
      <View style={styles.header}>
        <Text style={styles.logo}>RAFIK <Text style={styles.logoBlue}>SHORTS</Text></Text>
        <TouchableOpacity onPress={() => setBangla(!bangla)} style={styles.lang}>
          <Text style={styles.langText}>{bangla ? "বাংলা" : "EN"}</Text>
        </TouchableOpacity>
      </View>

      {tab === "Home" && (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.heading}>{bangla ? "আপনার জন্য" : "For You"}</Text>
          {demoVideos.map(item => (
            <View key={item.id} style={styles.videoCard}>
              <View style={styles.videoPlaceholder}>
                <Text style={styles.play}>▶</Text>
                <Text style={styles.demoLabel}>VIDEO PREVIEW PLACEHOLDER</Text>
                <Text style={styles.tag}>{item.tag}</Text>
              </View>
              <Text style={styles.creator}>{item.creator}</Text>
              <Text style={styles.caption}>{item.caption}</Text>
              <View style={styles.actions}>
                <TouchableOpacity onPress={() => toggleLike(item.id)} style={styles.action}>
                  <Text style={styles.actionText}>{liked.includes(item.id) ? "♥" : "♡"} {item.likes}</Text>
                </TouchableOpacity>
                <Text style={styles.actionText}>◯ মন্তব্য</Text>
                <Text style={styles.actionText}>↗ শেয়ার</Text>
              </View>
            </View>
          ))}
          <Text style={styles.note}>এগুলো ডেমো কার্ড। বাস্তব ভিডিও ফিড ও সার্ভার সংযোগ পরের ধাপে যুক্ত হবে।</Text>
        </ScrollView>
      )}

      {tab === "Explore" && (
        <View style={styles.content}>
          <Text style={styles.heading}>Explore</Text>
          <TextInput value={query} onChangeText={setQuery} placeholder="ভিডিও বা ক্রিয়েটর খুঁজুন" placeholderTextColor="#778199" style={styles.input} />
          <Text style={styles.note}>সার্চ এখন UI ডেমো; সার্ভার-ভিত্তিক ফলাফল পরে যুক্ত হবে।</Text>
        </View>
      )}

      {tab === "Upload" && (
        <View style={styles.content}>
          <Text style={styles.heading}>ভিডিও আপলোড</Text>
          <Text style={styles.note}>ফোনের Gallery থেকে একটি ভিডিও নির্বাচন করুন।</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={chooseVideo}>
            <Text style={styles.primaryText}>＋ ভিডিও নির্বাচন করুন</Text>
          </TouchableOpacity>
          {videoUri ? <Text style={styles.smallText}>ভিডিও নির্বাচিত হয়েছে: {videoUri.split("/").pop()}</Text> : null}
          <Text style={styles.warning}>নোট: এই সংস্করণে ভিডিও সার্ভারে প্রকাশ হয় না। আপলোড ব্যাকএন্ড, স্টোরেজ ও মডারেশন এখনো তৈরি হয়নি।</Text>
        </View>
      )}

      {tab === "Inbox" && (
        <View style={styles.content}>
          <Text style={styles.heading}>Inbox</Text>
          <Text style={styles.note}>মেসেজিং ফিচার পরবর্তী সংস্করণে যুক্ত হবে।</Text>
        </View>
      )}

      {tab === "Profile" && (
        <View style={styles.content}>
          <View style={styles.avatar}><Text style={styles.avatarText}>R</Text></View>
          <Text style={styles.profileName}>Rafik Shorts User</Text>
          <Text style={styles.note}>Creator Level 1 · নতুন ক্রিয়েটর</Text>
          <View style={styles.stats}>
            <View><Text style={styles.statNumber}>0</Text><Text style={styles.note}>ভিডিও</Text></View>
            <View><Text style={styles.statNumber}>0</Text><Text style={styles.note}>ফলোয়ার</Text></View>
            <View><Text style={styles.statNumber}>0</Text><Text style={styles.note}>ফলোয়িং</Text></View>
          </View>
          <Text style={styles.warning}>প্রোফাইল, লগইন, ফলো ও ক্রিয়েটর রিওয়ার্ড এখনো ডেমো পর্যায়ে।</Text>
        </View>
      )}

      <View style={styles.bottomNav}>
        {nav.map(item => (
          <TouchableOpacity key={item} onPress={() => setTab(item)} style={styles.navItem}>
            <Text style={[styles.navText, tab === item && styles.navActive]}>{item === "Home" ? "⌂" : item === "Explore" ? "⌕" : item === "Upload" ? "＋" : item === "Inbox" ? "✉" : "◉"}</Text>
            <Text style={[styles.navLabel, tab === item && styles.navActive]}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#080B14" },
  header: { height: 58, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#1B2335" },
  logo: { color: "#FFFFFF", fontSize: 19, fontWeight: "900", letterSpacing: 1.2 },
  logoBlue: { color: "#28A7FF" },
  lang: { backgroundColor: "#17243A", paddingHorizontal: 13, paddingVertical: 7, borderRadius: 16 },
  langText: { color: "#D9ECFF", fontWeight: "700" },
  content: { padding: 18, paddingBottom: 28, flexGrow: 1 },
  heading: { color: "#FFFFFF", fontSize: 23, fontWeight: "800", marginBottom: 16 },
  videoCard: { backgroundColor: "#111827", borderRadius: 18, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: "#202D43" },
  videoPlaceholder: { height: 330, borderRadius: 13, backgroundColor: "#17243A", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  play: { color: "#39AEFF", fontSize: 48 },
  demoLabel: { color: "#A9B9D0", fontSize: 11, marginTop: 8, letterSpacing: 1 },
  tag: { position: "absolute", bottom: 12, left: 12, color: "#FFFFFF", backgroundColor: "#1679C9", overflow: "hidden", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  creator: { color: "#FFFFFF", fontWeight: "800", fontSize: 15, marginTop: 12 },
  caption: { color: "#C5CDDA", marginTop: 5, lineHeight: 21 },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#263249" },
  action: { paddingVertical: 5 },
  actionText: { color: "#D7E5F5", fontWeight: "600" },
  note: { color: "#9BA9BD", lineHeight: 21, marginTop: 8 },
  input: { color: "#FFFFFF", backgroundColor: "#141E30", borderWidth: 1, borderColor: "#2A3A55", borderRadius: 12, padding: 14 },
  primaryButton: { backgroundColor: "#168BE0", padding: 16, borderRadius: 13, alignItems: "center", marginTop: 18 },
  primaryText: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
  smallText: { color: "#B7C9DD", marginTop: 16 },
  warning: { color: "#EBCB88", backgroundColor: "#2A2419", padding: 12, borderRadius: 10, marginTop: 18, lineHeight: 20 },
  bottomNav: { height: 66, borderTopWidth: 1, borderTopColor: "#1B2335", backgroundColor: "#0D1320", flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
  navItem: { alignItems: "center", minWidth: 55 },
  navText: { color: "#8794A9", fontSize: 22, fontWeight: "700" },
  navLabel: { color: "#8794A9", fontSize: 10, marginTop: 2 },
  navActive: { color: "#35AFFF" },
  avatar: { width: 82, height: 82, borderRadius: 41, backgroundColor: "#168BE0", alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 30 },
  avatarText: { color: "#FFFFFF", fontSize: 34, fontWeight: "900" },
  profileName: { color: "#FFFFFF", fontSize: 20, fontWeight: "800", textAlign: "center", marginTop: 14 },
  stats: { flexDirection: "row", justifyContent: "space-around", marginTop: 28, padding: 18, backgroundColor: "#111827", borderRadius: 14 },
  statNumber: { color: "#FFFFFF", fontWeight: "900", fontSize: 20, textAlign: "center" }
});