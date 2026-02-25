"use client";
import React, { useEffect } from "react";
import { Unity, useUnityContext } from "react-unity-webgl";

export default function GamePage() {
  // 🚨 จุดสำคัญ: เปิดไปดูในโฟลเดอร์ public/trash-game/Build ของคุณ
  // ว่าไฟล์มันชื่อว่าอะไร (เช่น gamewebunity.loader.js หรือ Build.loader.js)
  // แล้วแก้ชื่อไฟล์ทั้ง 4 บรรทัดข้างล่างนี้ให้ตรงกับชื่อไฟล์จริงของคุณเป๊ะๆ นะครับ!
  const { unityProvider, sendMessage, isLoaded } = useUnityContext({
    loaderUrl: "/trash-game/Build/gamewebunityV2.loader.js", 
    dataUrl: "/trash-game/Build/gamewebunityV2.data",
    frameworkUrl: "/trash-game/Build/gamewebunityV2.framework.js",
    codeUrl: "/trash-game/Build/gamewebunityV2.wasm",
  });




  // ในไฟล์หน้าเกม
// ภายในฟังก์ชัน GamePage()
useEffect(() => {
  if (isLoaded) {
    // ดึงไอดีที่บันทึกไว้จากการ Login
    const savedUserId = localStorage.getItem("currentUserId");
    
    if (savedUserId) {
      console.log("🎮 ส่ง ID จริงเข้าเกม:", savedUserId);
      sendMessage("ApiManager", "ReceiveUserIdFromWeb", savedUserId);
    } else {
      console.warn("⚠️ ไม่พบ ID ยูสเซอร์ กรุณา Login ก่อน");
    }
  }
}, [isLoaded, sendMessage]);

  return (
    <div className="flex flex-col justify-center items-center min-h-screen bg-slate-100 p-4">
      <h1 className="text-4xl font-extrabold text-green-700 mb-6 drop-shadow-sm">
        Trash Sort Master
      </h1>
      
      {/* จอทีวีแสดงผลเกม */}
      <div className="relative w-[960px] h-[600px] shadow-2xl rounded-xl overflow-hidden border-8 border-white bg-slate-800 flex justify-center items-center">
        
        {/* ข้อความโหลดดิ้ง */}
        {!isLoaded && (
          <div className="absolute flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-white text-xl font-bold animate-pulse">กำลังโหลดตัวเกม...</p>
          </div>
        )}
        
        <Unity 
          unityProvider={unityProvider} 
          style={{ 
            width: "100%", 
            height: "100%", 
            visibility: isLoaded ? "visible" : "hidden" 
          }} 
        />
      </div>
    </div>
  );
}