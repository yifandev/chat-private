"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { useUsername } from "@/hooks/use-username";
import { client } from "@/lib/client";
import Alert from "@/components/ui/alert";

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function HomePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { username } = useUsername();

  /* ------------------------------------------------------------------------ */
  /*                                 URL State                                */
  /* ------------------------------------------------------------------------ */

  const wasDestroyed = searchParams.get("destroyed") === "true";
  const error = searchParams.get("error");

  /* ------------------------------------------------------------------------ */
  /*                                 Mutation                                 */
  /* ------------------------------------------------------------------------ */

  const { mutate: createRoom, isPending } = useMutation({
    mutationFn: async () => {
      const res = await client.room.create.post();
      return res.data;
    },
    onSuccess: (data) => {
      if (!data?.roomId) return;
      router.push(`/room/${data.roomId}`);
    },
  });

  /* ------------------------------------------------------------------------ */
  /*                                   Render                                 */
  /* ------------------------------------------------------------------------ */

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        {/* ------------------------------------------------------------------ */}
        {/* Alerts                                                             */}
        {/* ------------------------------------------------------------------ */}

        {wasDestroyed && (
          <Alert
            title="ROOM DESTROYED"
            description="All messages were permanently deleted."
          />
        )}

        {error === "room-not-found" && (
          <Alert
            title="ROOM NOT FOUND"
            description="This room may have expired or never existed."
          />
        )}

        {error === "room-full" && (
          <Alert
            title="ROOM FULL"
            description="This room is at maximum capacity."
          />
        )}

        {/* ------------------------------------------------------------------ */}
        {/* Header                                                             */}
        {/* ------------------------------------------------------------------ */}

        <header className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-green-500">
            {">"} Private_Chat
          </h1>
          <p className="text-sm text-zinc-500">
            A private, self-destructing chat room
          </p>
        </header>

        {/* ------------------------------------------------------------------ */}
        {/* Card                                                               */}
        {/* ------------------------------------------------------------------ */}

        <section className="border border-zinc-800 bg-zinc-900/60 p-6 backdrop-blur-md">
          <div className="space-y-5">
            {/* Identity */}
            <div className="space-y-2">
              <label className="text-sm text-zinc-500">Your Identity</label>
              <div className="border border-zinc-800 bg-zinc-950 p-3 font-mono text-sm text-zinc-400">
                {username}
              </div>
            </div>

            {/* Action */}
            <button
              onClick={() => createRoom()}
              disabled={isPending}
              className="w-full cursor-pointer bg-zinc-100 p-3 text-sm font-bold text-black transition-colors hover:bg-zinc-50 disabled:opacity-50"
            >
              {isPending ? "CREATING..." : "CREATE SECURE ROOM"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
