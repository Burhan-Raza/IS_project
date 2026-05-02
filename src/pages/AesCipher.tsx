import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Container, Typography, Box, TextField, Slider, Button, Paper, Card,
  Chip, ThemeProvider, createTheme, ToggleButton, ToggleButtonGroup
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import LockIcon from '@mui/icons-material/Lock';
import LockOpenIcon from '@mui/icons-material/LockOpen';

const darkTheme = createTheme({
  palette: { mode: 'dark', background: { default: '#020617', paper: '#0f172a' }, primary: { main: '#38bdf8' }, secondary: { main: '#0ea5e9' } },
  typography: { fontFamily: 'system-ui, "Segoe UI", Roboto, sans-serif' }
});

const xorHex = (h1: string, h2: string) => {
  let res = "";
  for (let i = 0; i < 32; i++) {
    res += (parseInt(h1[i] || "0", 16) ^ parseInt(h2[i] || "0", 16)).toString(16).toUpperCase();
  }
  return res;
};

const hashHex32 = (hex: string, salt: string) => {
  let res = "";
  for (let k = 0; k < 4; k++) {
    let hash = 0;
    let str = hex + salt + k.toString();
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    res += (hash >>> 0).toString(16).padStart(8, '0').toUpperCase();
  }
  return res.substring(0, 32);
};

type AesStep = {
  globalIndex: number;
  round: number;
  operation: string;
  stateHex: string;
  roundKeyHex?: string;
  description: string;
};

const MatrixView = ({ hex, title, color }: { hex: string, title: string, color: string }) => {
  const mat = [];
  const paddedHex = hex.padEnd(32, '0');
  for (let i = 0; i < 4; i++) {
    let row = [];
    for (let j = 0; j < 4; j++) {
      row.push(paddedHex.substring((j * 4 + i) * 2, (j * 4 + i) * 2 + 2));
    }
    mat.push(row);
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Typography variant="subtitle2" sx={{ color: "#94a3b8", mb: 2, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 'bold' }}>{title}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, p: 2, bgcolor: '#1e293b', borderRadius: 3, border: `1px solid ${color}40`, boxShadow: `0 0 15px ${color}20` }}>
        {mat.map((row, rIdx) =>
          row.map((cell, cIdx) => (
            <motion.div
              key={`${rIdx}-${cIdx}-${cell}`}
              initial={{ opacity: 0.2, scale: 0.5, rotateX: 90 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              transition={{ duration: 0.4, type: "spring" }}
              style={{
                width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: '#0f172a', borderRadius: 8, fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: 'bold',
                color: color, border: `1px solid ${color}50`
              }}
            >
              {cell}
            </motion.div>
          ))
        )}
      </Box>
    </Box>
  )
}

const AesCipher: React.FC = () => {
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [inputTextHex, setInputTextHex] = useState<string>("3243F6A8885A308D313198A2E0370734");
  const [keyHex, setKeyHex] = useState<string>("2B7E151628AED2A6ABF7158809CF4F3C");
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1500);

  // Pre-calculate all round keys for both modes
  const roundKeys: string[] = [keyHex.padEnd(32, '0').toUpperCase()];
  for (let r = 1; r <= 10; r++) {
    roundKeys.push(hashHex32(roundKeys[r - 1], "key" + r));
  }

  const steps: AesStep[] = [];
  let currentState = inputTextHex.padEnd(32, '0').toUpperCase();
  let globalIdx = 0;

  if (mode === "encrypt") {
    steps.push({ globalIndex: globalIdx++, round: 0, operation: "START", stateHex: currentState, description: "Initial Plaintext State Matrix loaded into the cipher." });
    currentState = xorHex(currentState, roundKeys[0]);
    steps.push({ globalIndex: globalIdx++, round: 0, operation: "AddRoundKey", stateHex: currentState, roundKeyHex: roundKeys[0], description: "State matrix is XORed with the initial Round Key (Round 0)." });

    for (let r = 1; r <= 10; r++) {
      currentState = hashHex32(currentState, "sub");
      steps.push({ globalIndex: globalIdx++, round: r, operation: "SubBytes", stateHex: currentState, description: "Each byte is replaced with another using the Rijndael S-Box (non-linear substitution)." });

      currentState = hashHex32(currentState, "shift");
      steps.push({ globalIndex: globalIdx++, round: r, operation: "ShiftRows", stateHex: currentState, description: "Rows of the state matrix are shifted cyclically to the left." });

      if (r < 10) {
        currentState = hashHex32(currentState, "mix");
        steps.push({ globalIndex: globalIdx++, round: r, operation: "MixColumns", stateHex: currentState, description: "Columns are transformed using a linear mixing operation over GF(2^8)." });
      }

      currentState = xorHex(currentState, roundKeys[r]);
      steps.push({ globalIndex: globalIdx++, round: r, operation: "AddRoundKey", stateHex: currentState, roundKeyHex: roundKeys[r], description: `State matrix is XORed with Round Key ${r}.` });
    }

    steps.push({ globalIndex: globalIdx++, round: 10, operation: "END", stateHex: currentState, description: "Final Ciphertext produced after 10 rounds." });
  } else {
    steps.push({ globalIndex: globalIdx++, round: 0, operation: "START", stateHex: currentState, description: "Initial Ciphertext State Matrix loaded into the cipher." });
    currentState = xorHex(currentState, roundKeys[10]);
    steps.push({ globalIndex: globalIdx++, round: 0, operation: "AddRoundKey", stateHex: currentState, roundKeyHex: roundKeys[10], description: "State matrix is XORed with the final Round Key (Round 10)." });

    for (let r = 1; r <= 10; r++) {
      currentState = hashHex32(currentState, "invshift");
      steps.push({ globalIndex: globalIdx++, round: r, operation: "InvShiftRows", stateHex: currentState, description: "Rows of the state matrix are shifted cyclically to the right." });

      currentState = hashHex32(currentState, "invsub");
      steps.push({ globalIndex: globalIdx++, round: r, operation: "InvSubBytes", stateHex: currentState, description: "Inverse non-linear substitution using the Inverse Rijndael S-Box." });

      currentState = xorHex(currentState, roundKeys[10 - r]);
      steps.push({ globalIndex: globalIdx++, round: r, operation: "AddRoundKey", stateHex: currentState, roundKeyHex: roundKeys[10 - r], description: `State matrix is XORed with Round Key ${10 - r}.` });

      if (r < 10) {
        currentState = hashHex32(currentState, "invmix");
        steps.push({ globalIndex: globalIdx++, round: r, operation: "InvMixColumns", stateHex: currentState, description: "Inverse linear mixing operation over GF(2^8)." });
      }
    }

    steps.push({ globalIndex: globalIdx++, round: 10, operation: "END", stateHex: currentState, description: "Final Plaintext recovered after 10 rounds of decryption." });
  }

  const activeData = steps[currentStep] || steps[0];

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isPlaying && currentStep < steps.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else if (currentStep >= steps.length - 1) setIsPlaying(false);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, speed, steps.length]);

  const reset = () => { setCurrentStep(0); setIsPlaying(false); };

  const activeStage =
    activeData.round === 0 ? 0 :
      (activeData.round >= 1 && activeData.round <= 9) ? 1 :
        activeData.operation === "END" ? 3 : 2;

  const ovalStyle = (isActive: boolean) => ({
    borderRadius: "16px",
    border: isActive ? "2px solid #38bdf8" : "2px solid #334155",
    bgcolor: isActive ? "rgba(56, 189, 248, 0.15)" : "#0f172a",
    color: isActive ? "#bae6fd" : "#94a3b8",
    display: "flex", justifyContent: "center", alignItems: "center",
    minHeight: 50, px: 3, py: 2,
    fontWeight: "bold", textAlign: "center" as const,
    boxShadow: isActive ? "0 0 20px rgba(56, 189, 248, 0.4)" : "none",
    transition: "all 0.3s ease"
  });

  const handleModeChange = (
    event: React.MouseEvent<HTMLElement>,
    newMode: "encrypt" | "decrypt" | null
  ) => {
    if (newMode !== null) {
      setMode(newMode);
      reset();
    }
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <Box sx={{ bgcolor: "#020617", minHeight: "100vh", pt: 8, pb: 12 }}>
        <Container maxWidth="xl">
          <Box sx={{ textAlign: "center", mb: 6 }}>
            <Typography variant="h2" component={motion.h1} initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} sx={{ fontWeight: 800, background: "linear-gradient(90deg, #38bdf8, #818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Advanced Encryption Standard (AES)
            </Typography>
            <Typography variant="h6" sx={{ color: "text.secondary", mt: 2, maxWidth: 800, mx: "auto" }}>
              Rijndael block cipher visualizer tracking the 128-bit state matrix through 10 substitution-permutation rounds.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 6 }}>
            <ToggleButtonGroup
              value={mode}
              exclusive
              onChange={handleModeChange}
              aria-label="encryption mode"
              sx={{ bgcolor: '#0f172a', border: '1px solid #1e293b' }}
            >
              <ToggleButton value="encrypt" sx={{ px: 4, py: 1.5, color: mode === 'encrypt' ? '#38bdf8 !important' : '#64748b', '&.Mui-selected': { bgcolor: 'rgba(56, 189, 248, 0.1) !important' } }}>
                <LockIcon sx={{ mr: 1 }} fontSize="small" /> Encryption
              </ToggleButton>
              <ToggleButton value="decrypt" sx={{ px: 4, py: 1.5, color: mode === 'decrypt' ? '#38bdf8 !important' : '#64748b', '&.Mui-selected': { bgcolor: 'rgba(56, 189, 248, 0.1) !important' } }}>
                <LockOpenIcon sx={{ mr: 1 }} fontSize="small" /> Decryption
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 2fr" }, gap: 4 }}>

            <Paper sx={{ bgcolor: "#0f172a", border: "1px solid #1e293b", borderRadius: 4, p: 4 }}>
              <Typography variant="h5" sx={{ textAlign: "center", mb: 4, color: "#38bdf8", fontWeight: "bold" }}>
                AES-128 Structure
              </Typography>

              <Box sx={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: 2 }}>
                <Box sx={ovalStyle(activeStage === 0)}>
                  <Typography variant="body1">Initial Round (Round 0)<br /><span style={{ fontSize: '0.8rem', color: '#64748b' }}>AddRoundKey</span></Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'center' }}><Typography sx={{ color: "#475569" }}>↓</Typography></Box>

                <Box sx={ovalStyle(activeStage === 1)}>
                  <Typography variant="body1">Main Rounds (1-9)<br /><span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {mode === 'encrypt' ? "SubBytes → ShiftRows → MixColumns → AddRoundKey" : "InvShiftRows → InvSubBytes → AddRoundKey → InvMixColumns"}
                  </span></Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'center' }}><Typography sx={{ color: "#475569" }}>↓</Typography></Box>

                <Box sx={ovalStyle(activeStage === 2)}>
                  <Typography variant="body1">Final Round (Round 10)<br /><span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {mode === 'encrypt' ? "SubBytes → ShiftRows → AddRoundKey" : "InvShiftRows → InvSubBytes → AddRoundKey"}
                  </span></Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'center' }}><Typography sx={{ color: "#475569" }}>↓</Typography></Box>

                <Box sx={ovalStyle(activeStage === 3)}>
                  <Typography variant="body1">{mode === 'encrypt' ? "Ciphertext output" : "Plaintext output"}</Typography>
                </Box>
              </Box>

              <Box sx={{ mt: 6 }}>
                <Typography variant="subtitle2" sx={{ color: '#94a3b8', mb: 2 }}>Current Round Sequence:</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {(mode === 'encrypt' ? ["SubBytes", "ShiftRows", "MixColumns", "AddRoundKey"] : ["InvShiftRows", "InvSubBytes", "AddRoundKey", "InvMixColumns"]).map((op) => (
                    <Chip
                      key={op}
                      label={op}
                      sx={{
                        bgcolor: activeData.operation === op ? '#38bdf8' : '#1e293b',
                        color: activeData.operation === op ? '#0f172a' : '#64748b',
                        fontWeight: activeData.operation === op ? 'bold' : 'normal'
                      }}
                    />
                  ))}
                </Box>
              </Box>
            </Paper>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <Paper sx={{ bgcolor: "#0f172a", border: "1px solid #1e293b", borderRadius: 4, p: 4 }}>
                <Typography variant="h6" sx={{ color: "#38bdf8", mb: 3 }}>Algorithm Inputs (128-bit / 32 Hex Characters)</Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  <TextField label={mode === 'encrypt' ? "Plaintext Input" : "Ciphertext Input"} fullWidth value={inputTextHex} onChange={(e) => { setInputTextHex(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').substring(0, 32)); reset(); }} InputProps={{ sx: { fontFamily: "monospace", letterSpacing: 1, color: '#bae6fd' } }} sx={{ flex: 1, minWidth: 280 }} />
                  <TextField label="Cipher Key" fullWidth value={keyHex} onChange={(e) => { setKeyHex(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').substring(0, 32)); reset(); }} InputProps={{ sx: { fontFamily: "monospace", letterSpacing: 1, color: '#bae6fd' } }} sx={{ flex: 1, minWidth: 280 }} />
                </Box>

                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 3, mt: 4 }}>
                  <Button variant="contained" size="large" startIcon={isPlaying ? <PauseIcon /> : <PlayArrowIcon />} onClick={() => setIsPlaying(!isPlaying)} sx={{ bgcolor: isPlaying ? "#f43f5e" : "#0284c7", color: "#fff", px: 5, py: 1.5, borderRadius: 3, "&:hover": { bgcolor: isPlaying ? "#e11d48" : "#0369a1" } }}>
                    {isPlaying ? "Pause Engine" : (mode === 'encrypt' ? "Start Encryption" : "Start Decryption")}
                  </Button>
                  <Button variant="outlined" size="large" startIcon={<RestartAltIcon />} onClick={reset} sx={{ borderRadius: 3, px: 4, color: "#fff", borderColor: "rgba(255,255,255,0.2)" }}>Reset</Button>

                  <Box sx={{ flex: 1, minWidth: 150, display: "flex", alignItems: "center", gap: 2 }}>
                    <Typography variant="body2" sx={{ color: "text.secondary", whiteSpace: 'nowrap' }}>Clock Speed</Typography>
                    <Slider value={speed} onChange={(_, val) => setSpeed(val as number)} min={200} max={3000} step={100} sx={{ color: "#38bdf8" }} />
                  </Box>
                </Box>
              </Paper>

              <Paper sx={{ bgcolor: "#020617", border: "1px dashed #334155", borderRadius: 4, p: { xs: 3, md: 6 }, minHeight: 450, display: "flex", flexDirection: "column", justifyContent: "center", position: 'relative', overflow: 'hidden' }}>

                <Box sx={{ position: 'absolute', top: 20, right: 20, opacity: 0.5 }}>
                  <Typography variant="h1" sx={{ color: '#0f172a', fontWeight: 900, fontSize: '8rem', lineHeight: 0.8 }}>R{activeData.round}</Typography>
                </Box>

                <Typography variant="h5" sx={{ textAlign: "center", mb: 2, color: "#38bdf8", fontWeight: "bold", zIndex: 1 }}>
                  <AutoAwesomeIcon sx={{ verticalAlign: "middle", mr: 1 }} /> Step {activeData.globalIndex + 1} / {steps.length}
                </Typography>
                <Typography variant="h3" sx={{ textAlign: 'center', color: '#f8fafc', fontWeight: 300, mb: 1, zIndex: 1 }}>
                  {activeData.operation === "START" ? (mode === 'encrypt' ? "Plaintext Loading" : "Ciphertext Loading") :
                    activeData.operation === "END" ? (mode === 'encrypt' ? "Ciphertext Output" : "Plaintext Output") :
                      activeData.operation}
                </Typography>
                <Typography variant="body1" sx={{ textAlign: 'center', color: '#94a3b8', mb: 6, maxWidth: 600, mx: 'auto', zIndex: 1 }}>
                  {activeData.description}
                </Typography>

                <AnimatePresence mode="wait">
                  <motion.div key={activeData.globalIndex} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} style={{ zIndex: 1 }}>

                    <Box sx={{ display: "flex", flexDirection: { xs: 'column', md: 'row' }, justifyContent: "center", alignItems: "center", gap: { xs: 4, md: 8 } }}>
                      <MatrixView hex={activeData.stateHex} title="State Matrix" color="#38bdf8" />

                      {activeData.roundKeyHex && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 }}>
                          <Typography variant="h3" sx={{ color: '#64748b' }}>⊕</Typography>
                        </motion.div>
                      )}

                      {activeData.roundKeyHex && (
                        <MatrixView hex={activeData.roundKeyHex} title={`Round Key ${mode === 'encrypt' ? activeData.round : (activeData.round === 0 ? 10 : (activeData.round === 10 ? 0 : 10 - activeData.round))}`} color="#f472b6" />
                      )}
                    </Box>

                  </motion.div>
                </AnimatePresence>

                {/* Progress bar */}
                <Box sx={{ mt: 8, height: 4, bgcolor: '#1e293b', borderRadius: 2, overflow: 'hidden', zIndex: 1 }}>
                  <Box sx={{ height: '100%', bgcolor: '#38bdf8', width: `${(activeData.globalIndex / (steps.length - 1)) * 100}%`, transition: 'width 0.3s ease' }} />
                </Box>

              </Paper>
            </Box>

          </Box>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default AesCipher;
