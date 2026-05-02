import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Container, Typography, Box, TextField, Slider, Button, Paper,
  Chip, ThemeProvider, createTheme, ToggleButton, ToggleButtonGroup
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import LockIcon from '@mui/icons-material/Lock';
import LockOpenIcon from '@mui/icons-material/LockOpen';

const darkTheme = createTheme({
  palette: { mode: 'dark', background: { default: '#020617', paper: '#0f172a' }, primary: { main: '#fbbf24' }, secondary: { main: '#f59e0b' } },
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

// Extremely simple pseudo-prime check for visualization
const isPrime = (num: number) => {
  for (let i = 2, s = Math.sqrt(num); i <= s; i++)
    if (num % i === 0) return false;
  return num > 1;
};

type RsaStep = {
  id: number;
  operation: string;
  math: string;
  valueHighlight: string;
  description: string;
};

const RsaCipher: React.FC = () => {
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [p, setP] = useState<number>(61);
  const [q, setQ] = useState<number>(53);
  const [eVal, setE] = useState<number>(17);

  const [inputVal, setInputVal] = useState<number>(65);

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(2000);

  // RSA Math
  const n = p * q;
  const phi = (p - 1) * (q - 1);

  // Find d
  let d = 1;
  while ((d * eVal) % phi !== 1) {
    d++;
    if (d > 100000) break; // safeguard
  }

  const ciphertext = modPow(inputVal, eVal, n);
  const plaintextDecrypted = modPow(inputVal, d, n);

  const encSteps: RsaStep[] = [
    { id: 0, operation: "Load Parameters", math: `Public Key (e, n) = (${eVal}, ${n})`, valueHighlight: `Message M = ${inputVal}`, description: "The sender loads the recipient's public key to begin the encryption process." },
    { id: 1, operation: "Exponentiation", math: `Mᵉ = ${inputVal}¹⁷`, valueHighlight: `Calculation initiated...`, description: "The message is raised to the power of the public exponent e." },
    { id: 2, operation: "Modulo Operation", math: `C = Mᵉ mod n`, valueHighlight: `C = ${inputVal}¹⁷ mod ${n}`, description: "The result is clamped using the modulo of n (the product of primes p and q)." },
    { id: 3, operation: "Ciphertext Generated", math: `C = ${ciphertext}`, valueHighlight: `Result: ${ciphertext}`, description: "The encryption is mathematically complete. The ciphertext can now be safely transmitted." }
  ];

  const decSteps: RsaStep[] = [
    { id: 0, operation: "Load Parameters", math: `Private Key (d, n) = (${d}, ${n})`, valueHighlight: `Ciphertext C = ${inputVal}`, description: "The recipient loads their mathematically linked private key to begin decryption." },
    { id: 1, operation: "Exponentiation", math: `Cᵈ = ${inputVal}^${d}`, valueHighlight: `Calculation initiated...`, description: "The ciphertext is raised to the power of the secret private exponent d." },
    { id: 2, operation: "Modulo Operation", math: `M = Cᵈ mod n`, valueHighlight: `M = ${inputVal}^${d} mod ${n}`, description: "The result is clamped using the modulo of n. Due to Euler's theorem, this reverses the encryption." },
    { id: 3, operation: "Plaintext Recovered", math: `M = ${plaintextDecrypted}`, valueHighlight: `Result: ${plaintextDecrypted}`, description: "The decryption is complete. The original plaintext message is perfectly recovered." }
  ];

  const steps = mode === 'encrypt' ? encSteps : decSteps;
  const activeData = steps[currentStep] || steps[0];

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isPlaying && currentStep < steps.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else if (currentStep >= steps.length - 1) setIsPlaying(false);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, speed, steps.length]);

  const reset = () => { setCurrentStep(0); setIsPlaying(false); };

  return (
    <ThemeProvider theme={darkTheme}>
      <Box sx={{ bgcolor: "#020617", minHeight: "100vh", pt: 8, pb: 12 }}>
        <Container maxWidth="xl">
          <Box sx={{ textAlign: "center", mb: 6 }}>
            <Typography variant="h2" component={motion.h1} initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} sx={{ fontWeight: 800, background: "linear-gradient(90deg, #fbbf24, #ea580c)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              RSA Cryptosystem
            </Typography>
            <Typography variant="h6" sx={{ color: "text.secondary", mt: 2, maxWidth: 800, mx: "auto" }}>
              Visualizing the asymmetric encryption relying on the mathematical difficulty of factoring large prime numbers.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 6 }}>
            <ToggleButtonGroup
              value={mode}
              exclusive
              onChange={(e, val) => { if (val) { setMode(val); reset(); setInputVal(val === 'encrypt' ? 65 : ciphertext); } }}
              sx={{ bgcolor: '#0f172a', border: '1px solid #1e293b' }}
            >
              <ToggleButton value="encrypt" sx={{ px: 4, py: 1.5, color: mode === 'encrypt' ? '#fbbf24 !important' : '#64748b', '&.Mui-selected': { bgcolor: 'rgba(251, 191, 36, 0.1) !important' } }}>
                <LockIcon sx={{ mr: 1 }} fontSize="small" /> Encryption Mode
              </ToggleButton>
              <ToggleButton value="decrypt" sx={{ px: 4, py: 1.5, color: mode === 'decrypt' ? '#fbbf24 !important' : '#64748b', '&.Mui-selected': { bgcolor: 'rgba(251, 191, 36, 0.1) !important' } }}>
                <LockOpenIcon sx={{ mr: 1 }} fontSize="small" /> Decryption Mode
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 2fr" }, gap: 4 }}>

            <Paper sx={{ bgcolor: "#0f172a", border: "1px solid #1e293b", borderRadius: 4, p: 4 }}>
              <Typography variant="h5" sx={{ textAlign: "center", mb: 4, color: "#fbbf24", fontWeight: "bold" }}>
                RSA Key Generation
              </Typography>

              <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <TextField type="number" label="Prime (p)" value={p} onChange={(e) => { setP(Number(e.target.value)); reset(); }} error={!isPrime(p)} helperText={!isPrime(p) && "Should be prime"} sx={{ flex: 1 }} />
                  <TextField type="number" label="Prime (q)" value={q} onChange={(e) => { setQ(Number(e.target.value)); reset(); }} error={!isPrime(q)} helperText={!isPrime(q) && "Should be prime"} sx={{ flex: 1 }} />
                </Box>
                <TextField type="number" label="Public Exponent (e)" value={eVal} onChange={(e) => { setE(Number(e.target.value)); reset(); }} fullWidth />

                <Box sx={{ bgcolor: '#1e293b', p: 3, borderRadius: 3, border: '1px dashed #334155', mt: 2 }}>
                  <Typography variant="subtitle2" sx={{ color: '#94a3b8', mb: 2 }}>Derived Keys:</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Typography sx={{ fontFamily: 'monospace', color: '#60a5fa' }}>n = p × q = {n}</Typography>
                    <Typography sx={{ fontFamily: 'monospace', color: '#64748b' }}>φ(n) = (p-1)(q-1) = {phi}</Typography>
                    <Typography sx={{ fontFamily: 'monospace', color: '#34d399' }}>Public Key: ({eVal}, {n})</Typography>
                    <Typography sx={{ fontFamily: 'monospace', color: '#f87171' }}>Private Key: ({d}, {n})</Typography>
                  </Box>
                </Box>
              </Box>
            </Paper>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <Paper sx={{ bgcolor: "#0f172a", border: "1px solid #1e293b", borderRadius: 4, p: 4 }}>
                <Typography variant="h6" sx={{ color: "#fbbf24", mb: 3 }}>Algorithm Execution</Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  <TextField type="number" label={mode === 'encrypt' ? "Plaintext Integer (M)" : "Ciphertext Integer (C)"} fullWidth value={inputVal} onChange={(e) => { setInputVal(Number(e.target.value)); reset(); }} InputProps={{ sx: { fontFamily: "monospace", color: '#fde68a' } }} sx={{ flex: 1 }} />
                </Box>

                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 3, mt: 4 }}>
                  <Button variant="contained" size="large" startIcon={isPlaying ? <PauseIcon /> : <PlayArrowIcon />} onClick={() => setIsPlaying(!isPlaying)} sx={{ bgcolor: isPlaying ? "#f43f5e" : "#d97706", color: "#fff", px: 5, py: 1.5, borderRadius: 3, "&:hover": { bgcolor: isPlaying ? "#e11d48" : "#b45309" } }}>
                    {isPlaying ? "Pause Engine" : (mode === 'encrypt' ? "Start Encryption" : "Start Decryption")}
                  </Button>
                  <Button variant="outlined" size="large" startIcon={<RestartAltIcon />} onClick={reset} sx={{ borderRadius: 3, px: 4, color: "#fff", borderColor: "rgba(255,255,255,0.2)" }}>Reset</Button>

                  <Box sx={{ flex: 1, minWidth: 150, display: "flex", alignItems: "center", gap: 2 }}>
                    <Typography variant="body2" sx={{ color: "text.secondary", whiteSpace: 'nowrap' }}>Clock Speed</Typography>
                    <Slider value={speed} onChange={(_, val) => setSpeed(val as number)} min={500} max={4000} step={500} sx={{ color: "#fbbf24" }} />
                  </Box>
                </Box>
              </Paper>

              <Paper sx={{ bgcolor: "#020617", border: "1px dashed #334155", borderRadius: 4, p: { xs: 3, md: 6 }, minHeight: 350, display: "flex", flexDirection: "column", justifyContent: "center", position: 'relative', overflow: 'hidden' }}>

                <Typography variant="h5" sx={{ textAlign: "center", mb: 2, color: "#fbbf24", fontWeight: "bold", zIndex: 1 }}>
                  <AutoAwesomeIcon sx={{ verticalAlign: "middle", mr: 1 }} /> Step {activeData.id + 1} / {steps.length}
                </Typography>
                <Typography variant="h4" sx={{ textAlign: 'center', color: '#f8fafc', fontWeight: 300, mb: 1, zIndex: 1 }}>
                  {activeData.operation}
                </Typography>
                <Typography variant="body1" sx={{ textAlign: 'center', color: '#94a3b8', mb: 6, maxWidth: 600, mx: 'auto', zIndex: 1 }}>
                  {activeData.description}
                </Typography>

                <AnimatePresence mode="wait">
                  <motion.div key={activeData.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.4 }} style={{ zIndex: 1 }}>

                    <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 3 }}>
                      <Box sx={{ bgcolor: '#1e293b', px: 6, py: 4, borderRadius: 4, border: '1px solid #334155', minWidth: 300, textAlign: 'center' }}>
                        <Typography variant="h4" sx={{ fontFamily: 'monospace', color: '#fde68a', letterSpacing: 2 }}>
                          {activeData.math}
                        </Typography>
                      </Box>

                      <Chip label={activeData.valueHighlight} sx={{ bgcolor: '#78350f', color: '#fef3c7', fontSize: '1.2rem', py: 3, px: 2, fontWeight: 'bold' }} />
                    </Box>

                  </motion.div>
                </AnimatePresence>

                {/* Progress bar */}
                <Box sx={{ mt: 8, height: 4, bgcolor: '#1e293b', borderRadius: 2, overflow: 'hidden', zIndex: 1 }}>
                  <Box sx={{ height: '100%', bgcolor: '#fbbf24', width: `${(activeData.id / (steps.length - 1)) * 100}%`, transition: 'width 0.4s ease' }} />
                </Box>

              </Paper>
            </Box>

          </Box>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default RsaCipher;
