import Image from "next/image";
import { ApiStatus } from "@/components/api-status";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
      <Image src="/logo.png" alt="RedFlag" width={220} height={219} priority />
      <p className="text-muted">An interactive AI scam detective game</p>
      <ApiStatus />
    </main>
  );
}
