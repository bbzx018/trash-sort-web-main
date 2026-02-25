"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import Link from "next/link"; // นำเข้า Link เพื่อทำปุ่มกลับไปหน้า Login

export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const router = useRouter();

    const handleRegister = async () => {
        // ยิงไปหา Endpoint signup ที่คุณทำไว้ใน NestJS
        const res = await fetch("http://localhost:3000/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: email, // เอาค่าจากช่อง email ไปใส่ในชื่อ username แทน
                password: password
            }),
        });

        if (res.ok) {
            alert("🎉 สมัครสมาชิกสำเร็จ! ไปหน้า Login กันเลย");
            router.push("./login");
        } else {
            const data = await res.json();
            alert("❌ สมัครไม่สำเร็จ: " + (data.message || "กรุณาลองใหม่อีกครั้ง"));
        }
    };

    // 🌟 ฟังก์ชันสมัครสมาชิกด้วย Google
    const handleGoogleSuccess = async (credentialResponse: any) => {
        const googleToken = credentialResponse.credential;
        console.log("กำลังส่ง Token ไปให้หลังบ้านสร้างบัญชี...");
        
        try {
            const res = await fetch("http://localhost:3000/auth/google", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token: googleToken }),
            });
            
            const data = await res.json();
            
            // ถ้าหลังบ้านสร้างบัญชี (หรือล็อกอิน) สำเร็จ
            if (res.ok && data.userId) {
                // เซฟข้อมูลลงเครื่อง
                localStorage.setItem("currentUserId", data.userId);
                if (data.access_token) localStorage.setItem("access_token", data.access_token);
                
                // แกะชื่อจาก Token มาโชว์
                const payload = JSON.parse(atob(googleToken.split('.')[1]));
                localStorage.setItem("username", payload.name || payload.email);

                alert("🎉 สมัครและเข้าสู่ระบบด้วย Google สำเร็จ!");
                router.push("/main"); // พาเข้าหน้า Main เลย ไม่ต้องไป Login ซ้ำ
            } else {
                alert("❌ สมัครไม่สำเร็จ: " + data.message);
            }
        } catch (error) {
            console.error("Google Signup Error:", error);
        }
    };

    return (
        // 🌟 ต้องครอบด้วย GoogleOAuthProvider แบบเดียวกับหน้า Login
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
            <div className="flex flex-col p-8 gap-4 max-w-sm mx-auto shadow-lg rounded-xl bg-white mt-10">
                <h1 className="text-2xl font-bold text-center text-green-600">สมัครสมาชิกใหม่</h1>
                
                <input type="email" placeholder="Email" className="border p-2 rounded text-gray-900"  onChange={(e) => setEmail(e.target.value)} />
                <input type="password" placeholder="Password (ขั้นต่ำ 6 ตัวอักษร)" className="border p-2 rounded text-gray-900" onChange={(e) => setPassword(e.target.value)} />
                
                <button onClick={handleRegister} className="bg-green-500 text-white p-2 rounded font-bold hover:bg-green-600 shadow-md">
                    สมัครสมาชิก
                </button>

                {/* 🌟 เส้นคั่นกลาง */}
                <div className="flex items-center my-2">
                    <div className="flex-1 border-t border-gray-300"></div>
                    <p className="mx-4 text-gray-400 font-semibold text-sm">หรือสมัครด้วย</p>
                    <div className="flex-1 border-t border-gray-300"></div>
                </div>

                {/* 🌟 ปุ่ม Google Login */}
                <div className="flex justify-center">
                    <GoogleLogin 
                        onSuccess={handleGoogleSuccess} 
                        onError={() => console.log("❌ สมัครด้วย Google ไม่สำเร็จ")} 
                        text="signup_with" // เปลี่ยนข้อความบนปุ่มเป็น Sign up with Google
                    />
                </div>

                {/* 🌟 ลิงก์กลับไปหน้า Login */}
                <div className="text-center mt-4 text-sm text-gray-500">
                    มีบัญชีอยู่แล้ว?{" "}
                    <Link href="/main/login" className="text-blue-500 hover:text-blue-600 font-bold underline">
                        เข้าสู่ระบบ
                    </Link>
                </div>

            </div>
        </GoogleOAuthProvider>
    );
}