import { redirect } from "next/navigation";
import {
  auth,
  isDevAuthEnabled,
  isDiscordConfigured,
} from "@/auth";
import { Footer } from "@/components/Footer";
import { LoginClient } from "@/components/LoginClient";
import { Navbar } from "@/components/Navbar";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await auth();
  const params = await searchParams;
  const callbackUrl = params.callbackUrl || "/vote";

  if (session?.user) {
    redirect(callbackUrl);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <LoginClient
          callbackUrl={callbackUrl}
          isDiscordConfigured={isDiscordConfigured}
          isDevAuthEnabled={isDevAuthEnabled}
        />
      </main>
      <Footer />
    </div>
  );
}
