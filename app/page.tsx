import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">AI Eval Hub</h1>
        <Button>立即估算</Button>
      </div>
    </main>
  );
}
