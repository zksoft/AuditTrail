import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "log", type: "function", stateMutability: "nonpayable", inputs: [{ name: "action", type: "string" }, { name: "subject", type: "string" }, { name: "details", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getLog", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "actor", type: "address" }, { name: "action", type: "string" }, { name: "subject", type: "string" }, { name: "details", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getMyTrail", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "actor", type: "address" }, { name: "action", type: "string" }, { name: "subject", type: "string" }, { name: "details", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "totalLogs", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#94a3b8";
const ACTIONS = ["CREATE", "UPDATE", "DELETE", "APPROVE", "REJECT", "TRANSFER", "ACCESS", "DEPLOY", "REVIEW", "CUSTOM"];
const ACTION_COLORS: Record<string, string> = { CREATE: "#4ade80", UPDATE: "#60a5fa", DELETE: "#ef4444", APPROVE: "#4ade80", REJECT: "#ef4444", TRANSFER: "#fbbf24", ACCESS: "#a78bfa", DEPLOY: "#f97316", REVIEW: "#38bdf8", CUSTOM: "#94a3b8" };

function LogEntry({ entry }: { entry: any }) {
  return (
    <div style={{ background: "#1e293b", borderRadius: 8, padding: "12px 14px", marginBottom: 6, borderLeft: `3px solid ${ACTION_COLORS[entry.action] ?? ACCENT}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: ACTION_COLORS[entry.action] ?? ACCENT, background: (ACTION_COLORS[entry.action] ?? ACCENT) + "22", padding: "2px 8px", borderRadius: 4 }}>{entry.action}</span>
          <span style={{ fontSize: 12, color: "#e2e8f0", fontWeight: 600 }}>{entry.subject}</span>
        </div>
        <span style={{ fontSize: 10, color: "#475569" }}>{formatDistanceToNow(Number(entry.timestamp))}</span>
      </div>
      {entry.details && <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>{entry.details}</div>}
      <div style={{ fontSize: 10, color: "#64748b" }}>by {shortAddr(entry.actor)}</div>
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"trail" | "mine" | "log">("trail");
  const [action, setAction] = useState(ACTIONS[0]);
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [customAction, setCustomAction] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalLogs" });
  const { data: recent, refetch: refetchRecent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(30)] });
  const { data: myIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyTrail", query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchRecent(); refetchMy(); setSubject(""); setDetails(""); setCustomAction(""); setTxHash(undefined); setTab("trail"); } }, [isSuccess]);

  const feed = (recent as any[]) ?? [];
  const myTrailIds = (myIds as bigint[]) ?? [];
  const finalAction = action === "CUSTOM" ? customAction : action;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔍 AuditTrail</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} events logged on-chain</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
          {(["trail", "mine", "log"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 12 }}>
              {t === "trail" ? "All Events" : t === "mine" ? "My Trail" : "+ Log Event"}
            </button>
          ))}
        </div>

        {tab === "trail" && (
          feed.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No events logged yet.</div> :
            feed.map((e: any, i: number) => <LogEntry key={i} entry={e} />)
        )}

        {tab === "mine" && (
          !address ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet first</div> :
            myTrailIds.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No events from you yet.</div> : (
              myTrailIds.slice().reverse().map(id => <LogItem key={id.toString()} id={id} />)
            )
        )}

        {tab === "log" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Action Type</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {ACTIONS.map(a => (
                      <button key={a} onClick={() => setAction(a)} style={{ padding: "4px 10px", background: action === a ? (ACTION_COLORS[a] ?? ACCENT) : "#0f172a", color: action === a ? "#000" : "#94a3b8", border: `1px solid ${action === a ? (ACTION_COLORS[a] ?? ACCENT) : "#334155"}`, borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{a}</button>
                    ))}
                  </div>
                </div>
                {action === "CUSTOM" && (
                  <input value={customAction} onChange={e => setCustomAction(e.target.value)} placeholder="Custom action name..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                )}
                <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject (what was acted on)..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={details} onChange={e => setDetails(e.target.value)} placeholder="Additional details..." rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 14 }} />
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "log", args: [finalAction, subject, details] }, { onSuccess: h => setTxHash(h) })} disabled={!subject || !finalAction || isPending} style={{ width: "100%", padding: 12, background: subject && finalAction ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: subject && finalAction ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Logging..." : isSuccess ? "✅ Logged!" : "🔍 Log Event"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LogItem({ id }: { id: bigint }) {
  const { data: entry } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLog", args: [id] });
  if (!entry) return null;
  return <LogEntry entry={entry as any} />;
}
