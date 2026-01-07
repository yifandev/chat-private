"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

import { useUsername } from "@/hooks/use-username";
import { client } from "@/lib/client";
import { useRealtime } from "@/lib/realtime-client";

/* -------------------------------------------------------------------------- */
/*                                   Utils                                    */
/* -------------------------------------------------------------------------- */

const formatTimeRemaining = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
};

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function Page() {
  const { roomId } = useParams<{ roomId: string }>();
  const router = useRouter();
  const { username } = useUsername();

  const inputRef = useRef<HTMLInputElement>(null);

  const [messageInput, setMessageInput] = useState("");
  const [copyStatus, setCopyStatus] = useState<"COPY" | "COPIED!">("COPY");
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);

  /* ------------------------------------------------------------------------ */
  /*                                   Queries                                */
  /* ------------------------------------------------------------------------ */

  const { data: ttlData } = useQuery({
    queryKey: ["room-ttl", roomId],
    queryFn: async () => {
      const res = await client.room.ttl.get({ query: { roomId } });
      return res.data;
    },
  });

  const { data: messagesData, refetch: refetchMessages } = useQuery({
    queryKey: ["messages", roomId],
    queryFn: async () => {
      const res = await client.messages.get({ query: { roomId } });
      return res.data;
    },
  });

  /* ------------------------------------------------------------------------ */
  /*                                  Mutations                               */
  /* ------------------------------------------------------------------------ */

  const { mutate: sendMessage, isPending } = useMutation({
    mutationFn: async (text: string) => {
      await client.messages.post(
        { sender: username, text },
        { query: { roomId } }
      );
    },
    onSuccess: () => {
      setMessageInput("");
      inputRef.current?.focus();
    },
  });

  const { mutate: destroyRoom } = useMutation({
    mutationFn: async () => {
      await client.room.delete(null, { query: { roomId } });
    },
  });

  /* ------------------------------------------------------------------------ */
  /*                                  Effects                                 */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (ttlData?.ttl !== undefined) {
      setTimeRemaining(ttlData.ttl);
    }
  }, [ttlData]);

  useEffect(() => {
    if (timeRemaining === null) return;

    if (timeRemaining <= 0) {
      router.push("/?destroyed=true");
      return;
    }

    const interval = setInterval(() => {
      setTimeRemaining((prev) => (prev !== null ? prev - 1 : prev));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeRemaining, router]);

  useRealtime({
    channels: [roomId],
    events: ["chat.message", "chat.destroy"],
    onData: ({ event }) => {
      if (event === "chat.message") refetchMessages();
      if (event === "chat.destroy") router.push("/?destroyed=true");
    },
  });

  /* ------------------------------------------------------------------------ */
  /*                                  Handlers                                */
  /* ------------------------------------------------------------------------ */

  const handleSendMessage = () => {
    if (!messageInput.trim() || isPending) return;
    sendMessage(messageInput);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopyStatus("COPIED!");

    setTimeout(() => setCopyStatus("COPY"), 300);
  };

  /* ------------------------------------------------------------------------ */
  /*                                   Render                                 */
  /* ------------------------------------------------------------------------ */

  return (
    <main className="flex h-screen flex-col overflow-hidden">
      {/* -------------------------------------------------------------------- */}
      {/* Header                                                               */}
      {/* -------------------------------------------------------------------- */}
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/30 p-4">
        <div className="flex items-center gap-4">
          {/* Room ID */}
          <div>
            <span className="text-xs uppercase text-zinc-500">Room ID</span>
            <div className="flex items-center gap-2">
              <span className="font-bold text-green-500">{roomId}</span>
              <button
                onClick={handleCopyLink}
                className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400 transition-colors hover:bg-zinc-700 hover:text-zinc-200"
              >
                {copyStatus}
              </button>
            </div>
          </div>

          <div className="h-8 w-px bg-zinc-800" />

          {/* Timer */}
          <div>
            <span className="text-xs uppercase text-zinc-500">
              Self-Destruct
            </span>
            <span
              className={`flex items-center gap-2 text-sm font-bold ${
                timeRemaining !== null && timeRemaining < 60
                  ? "text-red-500"
                  : "text-amber-500"
              }`}
            >
              {timeRemaining !== null
                ? formatTimeRemaining(timeRemaining)
                : "--:--"}
            </span>
          </div>
        </div>

        <button
          onClick={() => destroyRoom()}
          className="group flex items-center gap-2 rounded bg-zinc-800 px-3 py-1.5 text-xs font-bold text-zinc-400 transition-all hover:bg-red-600 hover:text-white"
        >
          <span className="group-hover:animate-pulse">💣</span>
          DESTROY NOW
        </button>
      </header>

      {/* -------------------------------------------------------------------- */}
      {/* Messages                                                             */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 scrollbar-thin">
        {messagesData?.messages.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="font-mono text-sm text-zinc-600">No messages yet.</p>
          </div>
        )}

        {messagesData?.messages.map((msg) => (
          <div key={msg.id}>
            <div className="mb-1 flex items-baseline gap-3">
              <span
                className={`text-xs font-bold ${
                  msg.sender === username ? "text-green-500" : "text-blue-500"
                }`}
              >
                {msg.sender === username ? "Anda" : msg.sender}
              </span>
              <span className="text-[10px] text-zinc-600">
                {format(msg.timestamp, "HH:mm")}
              </span>
            </div>

            <p className="break-all text-sm leading-relaxed text-zinc-300">
              {msg.text}
            </p>
          </div>
        ))}
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* Input                                                                */}
      {/* -------------------------------------------------------------------- */}
      <div className="border-t border-zinc-800 bg-zinc-900/30 p-4">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 animate-pulse text-green-500">
              &gt;
            </span>
            <input
              ref={inputRef}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              placeholder="Type message..."
              className="w-full border border-zinc-800 bg-black py-3 pl-8 pr-4 text-sm text-zinc-100 placeholder:text-zinc-700 transition-colors focus:border-zinc-700 focus:outline-none"
              autoFocus
            />
          </div>

          <button
            onClick={handleSendMessage}
            disabled={!messageInput.trim() || isPending}
            className="cursor-pointer bg-zinc-800 px-6 text-sm font-bold text-zinc-400 transition-all hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            SEND
          </button>
        </div>
      </div>
    </main>
  );
}
