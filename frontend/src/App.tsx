import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "declare", type: "function", stateMutability: "nonpayable", inputs: [{ name: "action", type: "string" }, { name: "details", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "witness", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getDeclaration", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "declarer", type: "address" }, { name: "action", type: "string" }, { name: "details", type: "string" }, { name: "witnessCount", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "declarer", type: "address" }, { name: "action", type: "string" }, { name: "details", type: "string" }, { name: "witnessCount", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyDeclarations", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "hasWitnessed", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalDeclarations", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#38bdf8";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "declare">("feed");
  const [action, setAction] = useState("");
  const [details, setDetails] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalDeclarations" });
  const { data: recent, refetch: refetchRecent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(15)] });

  useEffect(() => { if (isSuccess) { refetch(); refetchRecent(); setAction(""); setDetails(""); setTxHash(undefined); setTab("feed"); } }, [isSuccess]);

  const declarations = (recent as any[]) ?? [];
  const totalNum = Number(total ?? 0);

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>👁️ WitnessMe</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} declarations made</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["feed", "declare"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#000", fontWeight: 600, fontSize: 13 }}>
              {t === "feed" ? "Live Feed" : "Declare Action"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          <div>
            {declarations.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No declarations yet. Be the first!</div> :
              declarations.map((d: any, i: number) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10 }}>
                  <div style={{ fontWeight: 600, color: "#e2e8f0", fontSize: 14, marginBottom: 4 }}>{d.action}</div>
                  {d.details && <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8 }}>{d.details}</div>}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: "#475569" }}>by {shortAddr(d.declarer)} • {formatDistanceToNow(Number(d.createdAt))}</span>
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "witness", args: [BigInt(totalNum - 1 - i)] }, { onSuccess: h => setTxHash(h) })} disabled={!address || isPending} style={{ padding: "4px 10px", background: ACCENT + "22", color: ACCENT, border: `1px solid ${ACCENT}44`, borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 600 }}>
                      👁️ Witness ({d.witnessCount.toString()})
                    </button>
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {tab === "declare" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={action} onChange={e => setAction(e.target.value)} placeholder="What are you declaring? (I just...)" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={details} onChange={e => setDetails(e.target.value)} placeholder="Additional details (optional)..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 14 }} />
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "declare", args: [action, details] }, { onSuccess: h => setTxHash(h) })} disabled={!action || isPending} style={{ width: "100%", padding: 12, background: action ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: action ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Declaring..." : isSuccess ? "✅ Declared!" : "👁️ Declare & Get Witnessed"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
