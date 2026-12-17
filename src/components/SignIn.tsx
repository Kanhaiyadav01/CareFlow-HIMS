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
import Hospital from "./Hospital";
export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <main className="login">
      <section className="scene">
        <Brand />
        <Hospital />
        <article>
          <h1>
            Hospital operations,
            <br />
            seamlessly connected.
          </h1>
        </article>
      </section>
      <section className="credentials">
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
              setError(err instanceof Error ? err.message : "Sign in failed");
              setBusy(false);
            }
          }}
        >
          <VStack gap={6}>
            <header>
              <h2>Welcome back</h2>
              <p>Sign in to your CareFlow workspace.</p>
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
              <h3>Use a demo account</h3>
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
            <small className="text-center">
              For evaluation only. Use fictional patient data.
            </small>
          </VStack>
        </form>
      </section>
    </main>
  );
}
