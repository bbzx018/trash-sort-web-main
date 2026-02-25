"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import Link from "next/link"; 

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleLogin = async () => {
    try {
      const res = await fetch("http://localhost:3000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password: password }),
      });
      
      const data = await res.json();
      if (res.ok && data.access_token) {
        localStorage.setItem("access_token", data.access_token);
        
        // 🌟 แก้ไขตรงนี้: แกะ Payload ของ JWT ออกมาเพื่อเอา userId (sub)
        const payload = JSON.parse(atob(data.access_token.split('.')[1]));
        localStorage.setItem("currentUserId", payload.sub); // ใช้ payload.sub แทน data.userId
        localStorage.setItem("username", payload.username || payload.email); 
        
        router.push("/main"); 
      } else {
        alert("ล็อกอินไม่สำเร็จ: " + (data.message || "ข้อมูลไม่ถูกต้อง"));
      }
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    const googleToken = credentialResponse.credential;
    
    try {
      const res = await fetch("http://localhost:3000/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: googleToken }),
      });
      
      const data = await res.json();
      if (res.ok && data.userId) {
        localStorage.setItem("currentUserId", data.userId);
        if (data.access_token) localStorage.setItem("access_token", data.access_token);
        const payload = JSON.parse(atob(googleToken.split('.')[1]));
        localStorage.setItem("username", payload.name || payload.email);

        router.push("/main"); 
      } else {
        alert("ล็อกอินไม่สำเร็จ: " + data.message);
      }
    } catch (error) {
      console.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์:", error);
    }
  };

  return (
    <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
      <div className="flex flex-col p-8 gap-4 max-w-sm mx-auto shadow-lg rounded-xl bg-white mt-10">
        <h1 className="text-2xl font-bold text-center text-blue-600">Sign In เข้าไปเก็บขยะ</h1>
        
        <input type="text" placeholder="Username / Email" className="border p-2 rounded text-gray-900" onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Password" className="border p-2 rounded text-gray-900" onChange={(e) => setPassword(e.target.value)} />
        
        <button onClick={handleLogin} className="w-full bg-blue-500 text-white p-2 rounded hover:bg-blue-600 font-bold">
          Login
        </button>

        {/* 🌟 เปลี่ยนลิงก์ให้ชี้ไปที่ /main/register ของคุณแล้วครับ! */}
        <div className="text-center mt-2 text-sm text-gray-500">
          ยังไม่มีบัญชีใช่ไหม?{" "}
          <Link href="/main/register" className="text-green-500 hover:text-green-600 font-bold underline">
            สมัครสมาชิกที่นี่
          </Link>
        </div>

        <div className="flex items-center my-2">
          <div className="flex-1 border-t border-gray-300"></div>
          <p className="mx-4 text-gray-400 font-semibold text-sm">OR</p>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>

        <div className="flex justify-center">
          <GoogleLogin onSuccess={handleGoogleSuccess} onError={() => console.log("❌ ล็อกอิน Google ไม่สำเร็จ")} />
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}