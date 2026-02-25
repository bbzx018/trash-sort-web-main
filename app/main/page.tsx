"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function MainPage() {
    const [username, setUsername] = useState<string | null>(null);
    const [userId, setUserId] = useState<string | null>(null);
    const [totalPoints, setTotalPoints] = useState<number>(0);
    const [history, setHistory] = useState<any[]>([]);
    const [rewards, setRewards] = useState<any[]>([]);

    // 🌟 เพิ่ม State สำหรับเก็บของในกระเป๋า
    const [inventory, setInventory] = useState<any[]>([]);

    const [isAdmin, setIsAdmin] = useState(false);
    const [newRewardName, setNewRewardName] = useState("");
    const [newRewardPoints, setNewRewardPoints] = useState("");
    const [newRewardStock, setNewRewardStock] = useState("");

    const router = useRouter();

    useEffect(() => {
        const storedUserId = localStorage.getItem("currentUserId");
        const storedName = localStorage.getItem("username");
        const token = localStorage.getItem("access_token");

        if (storedUserId && storedName) {
            setUserId(storedUserId);
            setUsername(storedName);

            if (token) {
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    if (payload.role === 'admin') setIsAdmin(true);
                } catch (error) { }
            }

            fetchDashboardData(storedUserId);
        } else {
            fetchRewards();
        }
    }, []);

    const fetchDashboardData = async (uid: string) => {
        const token = localStorage.getItem("access_token");
        try {
            const userRes = await fetch(`http://localhost:3000/users/${uid}`, {
                headers: { "Authorization": `Bearer ${token}` },
                cache: "no-store"
            });
            if (userRes.ok) {
                const userData = await userRes.json();
                setTotalPoints(userData.totalPoints || 0);
                // 🌟 ดึงข้อมูลกระเป๋ามาแสดง
                setInventory(userData.inventory || []);
            }

            const historyRes = await fetch(`http://localhost:3000/recycle-logs/user/${uid}`, {
                headers: { "Authorization": `Bearer ${token}` },
                cache: "no-store"
            });
            if (historyRes.ok) {
                const historyData = await historyRes.json();
                const formattedHistory = historyData.map((log: any) => ({
                    id: log._id,
                    date: new Date(log.createdAt).toLocaleString('th-TH', {
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    }),
                    score: log.pointsEarned || 0,
                    game: `Trash Sort (${log.majorityWasteType || 'N/A'})`
                }));
                setHistory(formattedHistory);
            }

            fetchRewards();
        } catch (error) { }
    };

    const fetchRewards = async () => {
        try {
            const res = await fetch(`http://localhost:3000/rewards`);
            if (res.ok) {
                const data = await res.json();
                const formattedRewards = data.map((rw: any) => ({
                    id: rw._id,
                    name: rw.title,
                    pointsRequired: rw.pointCost || 0,
                    stock: rw.stock || 0, // 🌟 ดึงค่า stock (จำนวนของ) มาโชว์แทน
                }));
                setRewards(formattedRewards);
            }
        } catch (error) { }
    };

    const handleAddReward = async () => {
        if (!newRewardName || !newRewardPoints) return alert("กรุณากรอกข้อมูลให้ครบ!");
        const token = localStorage.getItem("access_token");
        if (!token) return alert("ไม่พบ Token กรุณาล็อกอินใหม่");

        try {
            const res = await fetch("http://localhost:3000/rewards", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: newRewardName,
                    pointCost: Number(newRewardPoints),
                    stock: Number(newRewardStock), // 🌟 ส่งจำนวนของไปให้ฐานข้อมูล
                })
            });

            if (res.ok) {
                alert("✅ เพิ่มของรางวัลสำเร็จ!");
                setNewRewardName("");
                setNewRewardPoints("");
                setNewRewardStock(""); // 🌟 ล้างช่องกรอกจำนวน
                fetchRewards();
            } else {
                alert("❌ คุณไม่มีสิทธิ์ (ไม่ใช่ Admin) หรือ Token หมดอายุ");
            }
        } catch (error) { }
    };
    const handleDeleteReward = async (id: string) => {
        if (!confirm("แน่ใจนะว่าจะลบของรางวัลชิ้นนี้?")) return;
        const token = localStorage.getItem("access_token");
        const res = await fetch(`http://localhost:3000/rewards/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
            alert("🗑️ ลบสำเร็จ!");
            fetchRewards();
        }
    };

    // ✏️ ฟังก์ชันแก้สต็อกของรางวัล (ใช้ Prompt ง่ายๆ สำหรับงานมหาลัย ไม่ต้องสร้างหน้าต่างซับซ้อน)
    const handleEditStock = async (id: string, currentStock: number) => {
        const newStock = prompt("กรอกจำนวนสต็อกใหม่:", currentStock.toString());
        if (newStock === null || newStock === "") return;

        const token = localStorage.getItem("access_token");
        const res = await fetch(`http://localhost:3000/rewards/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ stock: Number(newStock) })
        });
        if (res.ok) {
            alert("✅ อัปเดตสต็อกสำเร็จ!");
            fetchRewards();
        }
    };

    // 🌟 ฟังก์ชันแลกของรางวัลแบบสมบูรณ์
    const handleRedeem = async (rewardId: string, rewardName: string, pointsReq: number) => {
        if (totalPoints < pointsReq) return alert("❌ คะแนนของคุณไม่พอนะ ไปเล่นเกมเก็บแต้มเพิ่มเลย!");

        if (confirm(`คุณต้องการใช้ ${pointsReq} แต้ม เพื่อแลก "${rewardName}" ใช่หรือไม่?`)) {
            const token = localStorage.getItem("access_token");
            try {
                const res = await fetch("http://localhost:3000/rewards/redeem", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({ rewardId })
                });

                if (res.ok) {
                    alert(`🎉 แลกรางวัล "${rewardName}" สำเร็จ! ของอยู่ในกระเป๋าแล้ว`);
                    fetchDashboardData(userId!); // 🌟 ดึงข้อมูลใหม่เพื่ออัปเดตแต้มและกระเป๋าทันที!
                } else {
                    const err = await res.json();
                    alert("❌ " + err.message);
                }
            } catch (error) {
                console.error(error);
            }
        }
    };

    const handleLogout = async () => {
        const token = localStorage.getItem("access_token");

        // 🌟 1. ยิง API ไปทำลาย Refresh Token ที่หลังบ้านก่อน
        if (token) {
            try {
                await fetch("http://localhost:3000/auth/logout", {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` }
                });
            } catch (error) {
                console.error("Logout error", error);
            }
        }

        // 🌟 2. ล้างของในเครื่องทิ้งตามปกติ
        localStorage.removeItem("currentUserId");
        localStorage.removeItem("username");
        localStorage.removeItem("access_token");
        setUsername(null);
        setUserId(null);
        setIsAdmin(false);
        setTotalPoints(0);
        setHistory([]);
        setInventory([]);

        // เด้งกลับไปหน้าล็อกอิน
        router.push("/main/login");
    };

    return (
        <div className="min-h-screen bg-slate-100 pb-10">
            <nav className="bg-white shadow-sm p-4 px-8 flex justify-between items-center sticky top-0 z-10">
                <h1 className="text-3xl font-extrabold text-green-600 tracking-wider">
                    Eco<span className="text-blue-500">Sync</span>
                </h1>
                <div>
                    {username ? (
                        <div className="flex gap-4 items-center">
                            <div className="text-right">
                                <p className="font-bold text-gray-700">👤 {username} {isAdmin && <span className="text-xs bg-red-500 text-white px-2 py-1 rounded">Admin</span>}</p>
                                <p className="text-sm font-semibold text-green-500">🪙 {totalPoints} Eco Points</p>
                            </div>
                            <button onClick={handleLogout} className="text-red-500 hover:text-red-700 font-semibold px-2">
                                ออกจากระบบ
                            </button>
                        </div>
                    ) : (
                        <Link href="/main/login">
                            <button className="bg-blue-600 text-white px-6 py-2 rounded-full hover:bg-blue-700 font-bold shadow-md">
                                เข้าสู่ระบบ
                            </button>
                        </Link>
                    )}
                </div>
            </nav>

            <div className="max-w-7xl mx-auto mt-8 px-4 grid grid-cols-1 lg:grid-cols-3 gap-8">

                <div className="lg:col-span-2 space-y-8">
                    <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h2 className="text-2xl font-bold mb-4 text-gray-800 border-l-4 border-blue-500 pl-3">🎮 เกมพิทักษ์โลก</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-slate-50 rounded-xl overflow-hidden border hover:border-blue-400 transition flex flex-col">
                                <div className="h-32 bg-gradient-to-r from-blue-400 to-green-400 flex items-center justify-center">
                                    <span className="text-5xl">🗑️</span>
                                </div>
                                <div className="p-4 flex flex-col flex-grow">
                                    <h3 className="font-bold text-lg">Trash Sort Master</h3>
                                    <p className="text-gray-500 text-sm mb-4">แยกขยะให้ไว รับแต้มกระจาย!</p>
                                    {userId ? (
                                        <Link href="/main/game" className="mt-auto">
                                            <button className="w-full bg-blue-500 text-white py-2 rounded-lg font-bold hover:bg-blue-600 transition">
                                                ▶ เริ่มเล่น
                                            </button>
                                        </Link>
                                    ) : (
                                        <button disabled className="w-full mt-auto bg-gray-200 text-gray-500 py-2 rounded-lg font-bold">
                                            🔒 ล็อกอินเพื่อเล่น
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 🌟 กระเป๋าของฉัน (โชว์เมื่อล็อกอินแล้วเท่านั้น) */}
                    {userId && (
                        <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h2 className="text-2xl font-bold mb-4 text-gray-800 border-l-4 border-yellow-400 pl-3">🎒 กระเป๋าไอเทมของฉัน</h2>
                            {inventory.length > 0 ? (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                    {inventory.map((item, idx) => (
                                        <div key={idx} className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex flex-col items-center text-center shadow-sm">
                                            <span className="text-4xl mb-2">{item.icon || "🎁"}</span>
                                            <p className="font-bold text-gray-800 text-sm">{item.title}</p>
                                            <p className="text-xs text-gray-500 mt-1">ได้รับเมื่อ {new Date(item.redeemedAt).toLocaleDateString('th-TH')}</p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-400 text-center py-4">กระเป๋ายังว่างเปล่า ลองเอาแต้มไปแลกของสิ!</p>
                            )}
                        </section>
                    )}

                    {userId && (
                        <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h2 className="text-2xl font-bold mb-4 text-gray-800 border-l-4 border-purple-500 pl-3">📜 ประวัติการเล่นล่าสุด</h2>
                            {history.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-slate-100 text-gray-600 text-sm">
                                                <th className="p-3 rounded-tl-lg">วันที่เล่น</th>
                                                <th className="p-3">ชื่อเกม</th>
                                                <th className="p-3 rounded-tr-lg">คะแนนที่ได้</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {history.map((record) => (
                                                <tr key={record.id} className="border-b border-gray-50 hover:bg-slate-50">
                                                    <td className="p-3 text-sm text-gray-500">{record.date}</td>
                                                    <td className="p-3 text-sm font-semibold">{record.game}</td>
                                                    <td className="p-3 font-bold text-green-600">+{record.score} 🪙</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="text-gray-400 text-center py-4">ยังไม่มีประวัติการเล่น ลองไปเล่นสักตาสิ!</p>
                            )}
                        </section>
                    )}
                </div>

                <div className="lg:col-span-1 space-y-8">

                    {/* กล่อง Admin */}
                    {isAdmin && (
                        <section className="bg-red-50 p-6 rounded-2xl shadow-sm border border-red-200">
                            <h2 className="text-xl font-bold mb-4 text-red-700 flex items-center gap-2">
                                <span>⚙️</span> Admin: เพิ่มของรางวัล
                            </h2>
                            <div className="space-y-3">
                                <input type="text" placeholder="ชื่อของรางวัล (เช่น กระติกน้ำ)" value={newRewardName} onChange={(e) => setNewRewardName(e.target.value)} className="w-full p-2 border rounded text-black" />
                                <input type="number" placeholder="คะแนนที่ต้องใช้ (เช่น 500)" value={newRewardPoints} onChange={(e) => setNewRewardPoints(e.target.value)} className="w-full p-2 border rounded text-black" />
                                <input
                                    type="number"
                                    placeholder="จำนวนของรางวัล (เช่น 10)"
                                    value={newRewardStock}
                                    onChange={(e) => setNewRewardStock(e.target.value)}
                                    className="w-full p-2 border rounded text-black"
                                />
                                <button onClick={handleAddReward} className="w-full bg-red-600 text-white font-bold py-2 rounded hover:bg-red-700">
                                    + เพิ่มเข้าระบบ
                                </button>
                            </div>
                        </section>
                    )}

                    {/* กล่องร้านค้า */}
                    <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-24">
                        <h2 className="text-2xl font-bold mb-2 text-gray-800 border-l-4 border-orange-500 pl-3">🎁 แลกของรางวัล</h2>
                        <p className="text-sm text-gray-500 mb-6">ใช้ Eco Points ที่คุณสะสมมาแลกของรางวัลสุดพิเศษ!</p>

                        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                            {rewards.length > 0 ? rewards.map((reward) => (
                                <div key={reward.id} className="bg-slate-50 border rounded-xl p-4 flex flex-col gap-3 hover:shadow-md transition">
                                    <div className="flex items-center gap-3">
                                        {/* ❌ ลบ <span className="text-4xl">{reward.icon}</span> ออกไปเลย */}
                                        <div>
                                            <h4 className="font-bold text-gray-800 leading-tight">{reward.name}</h4>
                                            <p className="text-xs text-orange-500 font-semibold mt-1">ใช้ {reward.pointsRequired} คะแนน</p>
                                            {/* 🌟 แสดงจำนวนคงเหลือ */}
                                            <p className="text-xs text-blue-500 font-bold mt-1">เหลือ: {reward.stock} ชิ้น</p>
                                        </div>
                                    </div>

                                    {userId ? (
                                        <button
                                            onClick={() => handleRedeem(reward.id, reward.name, reward.pointsRequired)}
                                            // 🌟 เช็ก 2 อย่าง: แต้มพอไหม? และ ของหมดหรือยัง? (stock > 0)
                                            disabled={totalPoints < reward.pointsRequired || reward.stock <= 0}
                                            className={`w-full py-2 rounded-lg font-bold text-sm transition ${(totalPoints >= reward.pointsRequired && reward.stock > 0)
                                                ? "bg-orange-500 text-white hover:bg-orange-600 shadow-sm"
                                                : "bg-gray-200 text-gray-400 cursor-not-allowed"
                                                }`}

                                        >
                                            {reward.stock <= 0 ? "ของรางวัลหมด!" : (totalPoints >= reward.pointsRequired ? "แลกรางวัล" : "คะแนนไม่พอ")}
                                        </button>
                                    ) : (
                                        <button disabled className="w-full py-2 rounded-lg font-bold text-sm bg-gray-200 text-gray-400">
                                            ล็อกอินเพื่อแลก
                                        </button>

                                    )}
                                    {/* 🌟 โค้ดที่เพิ่มใหม่: โชว์ปุ่ม CRUD เฉพาะตอนที่ isAdmin เป็น true */}
                                    {isAdmin && (
                                        <div className="flex gap-2 mt-2 border-t pt-2">
                                            <button
                                                onClick={() => handleEditStock(reward.id, reward.stock)}
                                                className="flex-1 bg-blue-100 text-blue-600 py-1 rounded-lg text-xs font-bold hover:bg-blue-200 transition"
                                            >
                                                ✏️ แก้สต็อก
                                            </button>
                                            <button
                                                onClick={() => handleDeleteReward(reward.id)}
                                                className="flex-1 bg-red-100 text-red-600 py-1 rounded-lg text-xs font-bold hover:bg-red-200 transition"
                                            >
                                                🗑️ ลบ
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )) : (
                                <p className="text-center text-gray-400">ยังไม่มีของรางวัลในระบบ</p>
                            )}
                        </div>
                    </section>
                </div>

            </div>
        </div>
    );
}