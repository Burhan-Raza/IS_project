import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Container, Typography, Box, TextField, Slider, Button, Paper, Card,
  Chip, ThemeProvider, createTheme, Divider
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import PersonIcon from "@mui/icons-material/Person";
import PublicIcon from "@mui/icons-material/Public";

const darkTheme = createTheme({
  palette: { mode: 'dark', background: { default: '#020617', paper: '#0f172a' }, primary: { main: '#a855f7' }, secondary: { main: '#c084fc' } },
  typography: { fontFamily: 'system-ui, "Segoe UI", Roboto, sans-serif' }
});

const modPow = (base: number, exp: number, mod: number) => {
  let res = 1;
  base = base % mod;
  while (exp > 0) {
    if (exp % 2 === 1) res = (res * base) % mod;
    exp = Math.floor(exp / 2);
    base = (base * base) % mod;
  }
  return res;
};

type DhStep = {
  id: number;
  phase: string;
  aliceState: string;
  bobState: string;
  publicState: string;
  description: string;
  activeEntity: "alice" | "bob" | "public" | "both";
};

const DiffieHellman: React.FC = () => {
  const [p, setP] = useState<number>(23); // Prime
  const [g, setG] = useState<number>(5);  // Generator
  const [a, setA] = useState<number>(4);  // Alice Private
  const [b, setB] = useState<number>(3);  // Bob Private

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(2500);

  const A = modPow(g, a, p);
  const B = modPow(g, b, p);
  const secretA = modPow(B, a, p);
  const secretB = modPow(A, b, p);

  const steps: DhStep[] = [
    { id: 0, phase: "Initialization", aliceState: "Waiting...", bobState: "Waiting...", publicState: `Prime p = ${p}\nGenerator g = ${g}`, description: "Alice and Bob agree publicly on prime number p and base generator g.", activeEntity: "public" },
    { id: 1, phase: "Private Keys Generation", aliceState: `Selects Private Key\na = ${a}`, bobState: `Selects Private Key\nb = ${b}`, publicState: `p = ${p}, g = ${g}`, description: "Alice and Bob each independently choose a secret private key. This is never shared.", activeEntity: "both" },
    { id: 2, phase: "Public Keys Computation", aliceState: `Calculates Public A:\nA = gᵃ mod p\nA = ${g}^${a} mod ${p}\nA = ${A}`, bobState: `Calculates Public B:\nB = gᵇ mod p\nB = ${g}^${b} mod ${p}\nB = ${B}`, publicState: `p = ${p}, g = ${g}`, description: "They compute their respective public keys using modulo arithmetic.", activeEntity: "both" },
    { id: 3, phase: "Key Exchange (Alice → Bob)", aliceState: `Sends A = ${A} to Bob`, bobState: `Waiting for A...`, publicState: `Transferring A = ${A}\nOver Insecure Channel`, description: "Alice sends her calculated public key A to Bob across the public network.", activeEntity: "public" },
    { id: 4, phase: "Key Exchange (Bob → Alice)", aliceState: `Waiting for B...`, bobState: `Sends B = ${B} to Alice`, publicState: `Transferring B = ${B}\nOver Insecure Channel`, description: "Bob sends his calculated public key B to Alice across the public network.", activeEntity: "public" },
    { id: 5, phase: "Shared Secret Computation", aliceState: `Received B = ${B}\nComputes Secret S:\nS = Bᵃ mod p\nS = ${B}^${a} mod ${p}\nS = ${secretA}`, bobState: `Received A = ${A}\nComputes Secret S:\nS = Aᵇ mod p\nS = ${A}^${b} mod ${p}\nS = ${secretB}`, publicState: `Eve only sees:\np=${p}, g=${g}, A=${A}, B=${B}`, description: "They both calculate the shared secret. Because mathematically (gᵃ)ᵇ = (gᵇ)ᵃ, the secrets match perfectly!", activeEntity: "both" },
    { id: 6, phase: "Key Establishment Complete", aliceState: `Shared Secret Key: ${secretA}`, bobState: `Shared Secret Key: ${secretB}`, publicState: "Secure symmetric channel established.", description: "Alice and Bob now share the identical secret key without ever transmitting it directly. It can be used for AES.", activeEntity: "both" }
  ];

  const activeData = steps[currentStep] || steps[0];

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isPlaying && currentStep < steps.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else if (currentStep >= steps.length - 1) setIsPlaying(false);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, speed, steps.length]);

  const reset = () => { setCurrentStep(0); setIsPlaying(false); };

  const actorCardStyle = (isActive: boolean, color: string) => ({
    bgcolor: isActive ? `${color}15` : "#0f172a",
    border: `2px solid ${isActive ? color : "#1e293b"}`,
    borderRadius: 4, p: 4, minHeight: 280,
    boxShadow: isActive ? `0 0 20px ${color}40` : "none",
    transition: "all 0.4s ease", display: 'flex', flexDirection: 'column' as const, alignItems: 'center', textAlign: 'center' as const
  });

  return (
    <ThemeProvider theme={darkTheme}>
      <Box sx={{ bgcolor: "#020617", minHeight: "100vh", pt: 8, pb: 12 }}>
        <Container maxWidth="xl">
          <Box sx={{ textAlign: "center", mb: 6 }}>
            <Typography variant="h2" component={motion.h1} initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} sx={{ fontWeight: 800, background: "linear-gradient(90deg, #a855f7, #ec4899)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Diffie-Hellman Key Exchange
            </Typography>
            <Typography variant="h6" sx={{ color: "text.secondary", mt: 2, maxWidth: 800, mx: "auto" }}>
              Visualizing asymmetric mathematics establishing a shared symmetric secret over an insecure public channel.
            </Typography>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 2fr" }, gap: 4 }}>

            <Paper sx={{ bgcolor: "#0f172a", border: "1px solid #1e293b", borderRadius: 4, p: 4 }}>
              <Typography variant="h5" sx={{ textAlign: "center", mb: 4, color: "#a855f7", fontWeight: "bold" }}>
                Algorithm Parameters
              </Typography>

              <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <Box>
                  <Typography sx={{ color: '#ec4899', mb: 1, fontWeight: 'bold' }}>Public Channel (Known to Eve)</Typography>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <TextField type="number" label="Prime (p)" value={p} onChange={(e) => { setP(Number(e.target.value)); reset(); }} sx={{ flex: 1 }} />
                    <TextField type="number" label="Base (g)" value={g} onChange={(e) => { setG(Number(e.target.value)); reset(); }} sx={{ flex: 1 }} />
                  </Box>
                </Box>

                <Divider sx={{ borderColor: '#1e293b' }} />

                <Box>
                  <Typography sx={{ color: '#3b82f6', mb: 1, fontWeight: 'bold' }}>Alice's Private Identity</Typography>
                  <TextField type="number" label="Private Key (a)" fullWidth value={a} onChange={(e) => { setA(Number(e.target.value)); reset(); }} />
                </Box>

                <Box>
                  <Typography sx={{ color: '#10b981', mb: 1, fontWeight: 'bold' }}>Bob's Private Identity</Typography>
                  <TextField type="number" label="Private Key (b)" fullWidth value={b} onChange={(e) => { setB(Number(e.target.value)); reset(); }} />
                </Box>
              </Box>

              <Box sx={{ mt: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Button variant="contained" size="large" startIcon={isPlaying ? <PauseIcon /> : <PlayArrowIcon />} onClick={() => setIsPlaying(!isPlaying)} sx={{ bgcolor: isPlaying ? "#f43f5e" : "#a855f7", color: "#fff", py: 1.5, borderRadius: 3, "&:hover": { bgcolor: isPlaying ? "#e11d48" : "#9333ea" } }}>
                  {isPlaying ? "Pause Exchange" : "Start Protocol"}
                </Button>
                <Button variant="outlined" size="large" startIcon={<RestartAltIcon />} onClick={reset} sx={{ borderRadius: 3, color: "#fff", borderColor: "rgba(255,255,255,0.2)" }}>Reset State</Button>
              </Box>
            </Paper>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <Paper sx={{ bgcolor: "#020617", border: "1px dashed #334155", borderRadius: 4, p: { xs: 3, md: 6 }, minHeight: 650, display: "flex", flexDirection: "column", position: 'relative', overflow: 'hidden' }}>

                <Box sx={{ textAlign: 'center', mb: 4 }}>
                  <Chip label={`Phase ${activeData.id + 1} / ${steps.length}`} sx={{ bgcolor: '#a855f7', color: '#000', fontWeight: 'bold', mb: 2 }} />
                  <Typography variant="h4" sx={{ color: '#f8fafc', fontWeight: 'bold', mb: 1 }}>{activeData.phase}</Typography>
                  <Typography variant="body1" sx={{ color: '#94a3b8', maxWidth: 600, mx: 'auto' }}>{activeData.description}</Typography>
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2, flex: 1, alignItems: 'center' }}>

                  {/* ALICE */}
                  <Box sx={actorCardStyle(activeData.activeEntity === 'alice' || activeData.activeEntity === 'both', '#3b82f6')}>
                    <PersonIcon sx={{ fontSize: 60, color: '#3b82f6', mb: 2 }} />
                    <Typography variant="h5" sx={{ color: '#60a5fa', fontWeight: 'bold', mb: 3 }}>Alice</Typography>
                    <AnimatePresence mode="wait">
                      <motion.div key={activeData.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }}>
                        <Typography sx={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '1.1rem', lineHeight: 1.6 }}>
                          {activeData.aliceState}
                        </Typography>
                      </motion.div>
                    </AnimatePresence>
                  </Box>

                  {/* PUBLIC CHANNEL */}
                  <Box sx={actorCardStyle(activeData.activeEntity === 'public', '#ec4899')}>
                    <PublicIcon sx={{ fontSize: 60, color: '#ec4899', mb: 2 }} />
                    <Typography variant="h5" sx={{ color: '#f472b6', fontWeight: 'bold', mb: 3 }}>Public Channel</Typography>
                    <AnimatePresence mode="wait">
                      <motion.div key={activeData.id} initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
                        <Typography sx={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '1.1rem', lineHeight: 1.6 }}>
                          {activeData.publicState}
                        </Typography>
                      </motion.div>
                    </AnimatePresence>
                  </Box>

                  {/* BOB */}
                  <Box sx={actorCardStyle(activeData.activeEntity === 'bob' || activeData.activeEntity === 'both', '#10b981')}>
                    <PersonIcon sx={{ fontSize: 60, color: '#10b981', mb: 2 }} />
                    <Typography variant="h5" sx={{ color: '#34d399', fontWeight: 'bold', mb: 3 }}>Bob</Typography>
                    <AnimatePresence mode="wait">
                      <motion.div key={activeData.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }}>
                        <Typography sx={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '1.1rem', lineHeight: 1.6 }}>
                          {activeData.bobState}
                        </Typography>
                      </motion.div>
                    </AnimatePresence>
                  </Box>

                </Box>

                {/* Progress bar */}
                <Box sx={{ mt: 6, height: 4, bgcolor: '#1e293b', borderRadius: 2, overflow: 'hidden' }}>
                  <Box sx={{ height: '100%', bgcolor: '#a855f7', width: `${(activeData.id / (steps.length - 1)) * 100}%`, transition: 'width 0.4s ease' }} />
                </Box>

              </Paper>
            </Box>

          </Box>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default DiffieHellman;
