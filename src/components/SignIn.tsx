"use client";
import { useState } from "react";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  Stethoscope,
  Headset,
  ArrowRight,
} from "lucide-react";
import { VStack } from "@astryxdesign/core/VStack";
import { Brand } from "./Brand";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import Image from "next/image";
export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <main className="login">
      <Center axis="both">
        <section className="access">
          <Card padding={0} width="100%">
            <Grid
              columns={{ minWidth: 300, max: 2, repeat: "fit" }}
              align="stretch"
              gap={8}
              className="login-split-grid"
            >
              <section className="credentials">
                <Brand />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    setError("");
                    try {
                      const res = await fetch("/api/auth/login", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email, password }),
                      });
                      if (!res.ok) throw Error((await res.json()).error);
                      location.replace("/dashboard");
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "Sign in failed",
                      );
                      setBusy(false);
                    }
                  }}
                >
                  <VStack gap={5}>
                    <header>
                      <h1>Welcome back</h1>
                      <p>Sign in to your hospital workspace.</p>
                    </header>
                    <label>
                      Email address
                      <section className="inputIcon">
                        <Mail />
                        <input
                          autoComplete="username"
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@hospital.com"
                        />
                      </section>
                    </label>
                    <label>
                      Password
                      <section className="inputIcon">
                        <LockKeyhole />
                        <input
                          autoComplete="current-password"
                          type={show ? "text" : "password"}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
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
                    </label>
                    {error && (
                      <p className="error" role="alert">
                        {error}
                      </p>
                    )}
                    <button className="primary" disabled={busy}>
                      {busy ? "Signing in…" : "Sign in"}
                      <ArrowRight />
                    </button>
                    <section className="demo">
                      <Divider label="Use a demo account" />
                      <nav>
                        {["Admin", "Reception", "Doctor"].map((role, i) => {
                          const Icon = [ShieldCheck, Headset, Stethoscope][i];
                          return (
                            <button
                              key={role}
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
                  </VStack>
                </form>
                <small>For evaluation only. Use fictional patient data.</small>
              </section>
              <section className="login-split-image">
                <Image
                  src="/campus.webp"
                  fill
                  unoptimized
                  priority
                  alt="Sunlit entrance of a fictional hospital"
                />
                <h2>
                  Hospital operations,
                  <br />
                  seamlessly connected.
                </h2>
              </section>
            </Grid>
          </Card>
        </section>
      </Center>
    </main>
  );
}
