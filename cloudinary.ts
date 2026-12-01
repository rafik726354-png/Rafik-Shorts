// Free Cloudinary account required. Use an unsigned upload preset.
// Never place an API secret in this client app.
export const CLOUDINARY_CLOUD_NAME = "wu9ikg3n";
export const CLOUDINARY_UPLOAD_PRESET = "rafik_shorts_video";
export const cloudinaryReady = Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET);

export async function uploadVideo(uri: string): Promise<string> {
  if (!cloudinaryReady) throw new Error("ভিডিও আপলোড চালু করতে Cloudinary cloud name ও unsigned upload preset সেট করতে হবে।");
  const form = new FormData();
  form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  form.append("file", { uri, name: `rafik-${Date.now()}.mp4`, type: "video/mp4" } as any);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/video/upload`, { method: "POST", body: form });
  const data = await response.json();
  if (!response.ok || !data.secure_url) throw new Error(data?.error?.message || "ভিডিও আপলোড ব্যর্থ হয়েছে।");
  return data.secure_url as string;
}
