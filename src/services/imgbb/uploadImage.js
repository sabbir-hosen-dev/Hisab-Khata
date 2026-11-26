const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_MB = 5;

/** আপলোডের আগে ক্লায়েন্ট-সাইডে ছবি কম্প্রেস (ব্যান্ডউইথ সাশ্রয়) */
export const compressImage = (file, maxWidth = 1024, quality = 0.78) =>
  new Promise((resolve, reject) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return reject(new Error('শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করা যাবে।'));
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      return reject(new Error(`ছবির সাইজ ${MAX_FILE_SIZE_MB}MB-এর বেশি হতে পারবে না।`));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ফাইল পড়তে সমস্যা হয়েছে।'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('ছবি লোড করা সম্ভব হয়নি।'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; // PNG স্বচ্ছতা JPEG-এ কালো হওয়া এড়াতে
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('ইমেজ কম্প্রেশন ব্যর্থ হয়েছে।'))),
          'image/jpeg',
          quality
        );
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });

export const uploadImageToImgBB = async (file, onProgress) => {
  const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
  if (!apiKey) throw new Error('ImgBB API Key কনফিগার করা নেই।');

  onProgress?.(20);
  const compressedBlob = await compressImage(file);
  onProgress?.(50);

  const formData = new FormData();
  formData.append('image', compressedBlob, `hisab_khata_${Date.now()}.jpg`);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
    method: 'POST',
    body: formData,
  });
  onProgress?.(85);

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* ignore */
  }
  if (!response.ok || !data?.success) {
    throw new Error(data?.error?.message || 'ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
  }
  onProgress?.(100);

  return {
    url: data.data.display_url,
    thumbUrl: data.data.thumb?.url || data.data.display_url,
    deleteUrl: data.data.delete_url,
  };
};
