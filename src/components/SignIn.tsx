"use client";
import { useState } from "react";
import { Eye, EyeOff, ShieldCheck, Stethoscope, Headset } from "lucide-react";
import { VStack } from "@astryxdesign/core/VStack";
import { Brand } from "./Brand";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { ThemeToggle } from "./ThemeToggle";
import Image from "next/image";
export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <main className="login">
      <Image src="/atrium.webp" alt="" fill unoptimized priority />
      <ThemeToggle />
      <Center axis="both">
        <Card padding={8} width="100%" maxWidth={400} className="credentials">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              const timeout = AbortSignal.timeout(20_000);
              try {
                const res = await fetch("/api/auth/login", {
                  method: "POST",
                  signal: timeout,
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email, password }),
                });
                if (!res.ok) throw Error((await res.json()).error);
                location.replace("/dashboard");
              } catch (err) {
                setError(
                  timeout.aborted
                    ? "Sign-in timed out. Please try again."
                    : err instanceof TypeError
                      ? "Could not connect. Check your connection and try again."
                      : err instanceof Error
                        ? err.message
                        : "Sign in failed",
                );
                setBusy(false);
              }
            }}
          >
            <VStack gap={4} hAlign="stretch">
              <header>
                <Brand />
                <h1>Welcome back</h1>
                <p>Sign in to your hospital workspace.</p>
              </header>
              <input
                aria-label="Email address"
                autoComplete="username"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
              />
              <section className="inputIcon">
                <input
                  aria-label="Password"
                  autoComplete="current-password"
                  type={show ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                />
                <button
                  className="plain"
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </section>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button className="primary" disabled={busy} aria-busy={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </button>
              <section className="demo">
                <Divider label="Use a demo account" />
                <nav>
                  {["Admin", "Reception", "Doctor"].map((role, i) => {
                    const Icon = [ShieldCheck, Headset, Stethoscope][i];
                    return (
                      <button
                        key={role}
                        disabled={busy}
                        type="button"
                        aria-pressed={
                          email === role.toLowerCase() + "@careflow.test"
                        }
                        onClick={() => {
                          setEmail(role.toLowerCase() + "@careflow.test");
                          setPassword("CareDemo!48");
                          setError("");
                        }}
                      >
                        <Icon />
                        {role}
                      </button>
                    );
                  })}
                </nav>
              </section>
              <small>For evaluation only. Use fictional patient data.</small>
            </VStack>
          </form>
        </Card>
      </Center>
    </main>
  );
}
