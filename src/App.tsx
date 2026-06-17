import {
  Activity,
  Users,
  ClipboardCheck,
  BarChart3,
  Home,
  Plus,
  Search,
  ChevronRight,
  AlertTriangle,
  Info,
  Calendar,
  Layers,
  ArrowRight,
  LogOut,
  Sparkles,
  Download,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import React, { useState, useMemo, useEffect } from "react";
import { jsPDF } from "jspdf";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  Cell,
  ReferenceDot,
  ReferenceLine,
} from "recharts";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "./lib/utils";
import { TEST_DEFINITIONS } from "./constants";
import {
  Athlete,
  TestResult,
  TestDefinition,
  TestCategory,
  Position,
} from "./types";
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  onAuthStateChanged,
  User,
  OperationType,
  handleFirestoreError,
} from "./lib/firebase";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  addDoc,
} from "firebase/firestore";
import { EvaClubLogo } from "./components/EvaClubLogo";

// --- Utilities ---
const calculateAge = (birthDate: string) => {
  const birth = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const calculateAgeDecimal = (
  birthDate: string,
  evalDate: string = format(new Date(), "yyyy-MM-dd"),
) => {
  const birth = new Date(birthDate).getTime();
  const evaluation = new Date(evalDate).getTime();
  return Number(
    ((evaluation - birth) / (1000 * 60 * 60 * 24 * 365.25)).toFixed(2),
  );
};

const PHVEvaluation = ({
  athlete,
  onSave,
}: {
  athlete: Athlete;
  onSave: (
    val: number,
    secondary: Record<string, number>,
    interpretation: string,
  ) => void;
}) => {
  const [standingHeight, setStandingHeight] = useState("");
  const [sittingHeight, setSittingHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [evalDate, setEvalDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const calculate = () => {
    setError(null);
    const sH = Number(standingHeight);
    const sitH = Number(sittingHeight);
    const w = Number(weight);
    const ageDec = calculateAgeDecimal(athlete.birthDate, evalDate);

    // Validations
    if (!standingHeight || !sittingHeight || !weight || !evalDate) {
      setError("Todos los campos son obligatorios");
      return;
    }
    if (sH <= 0 || sitH <= 0 || w <= 0) {
      setError("Los valores deben ser mayores a cero");
      return;
    }
    if (sitH >= sH) {
      setError("La estatura sentado debe ser menor a la total");
      return;
    }
    if (ageDec < 6 || ageDec > 20) {
      setError("Esta fórmula no es precisa fuera del rango de 6 a 20 años");
      return;
    }

    const legLen = sH - sitH;
    let offset = 0;

    if (athlete.sex === "M") {
      offset =
        -9.236 +
        0.0002708 * legLen * sitH +
        -0.001663 * ageDec * legLen +
        0.007216 * ageDec * sitH +
        0.02292 * (w / sH) * 100;
    } else {
      offset =
        -9.376 +
        0.0001882 * legLen * sitH +
        0.0022 * ageDec * legLen +
        0.005841 * ageDec * sitH +
        -0.002658 * ageDec * w +
        0.07693 * (w / sH) * 100;
    }

    const phvAge = ageDec - offset;
    let diagnosis = "";
    let colorClass = "";

    if (offset < -1.0) {
      diagnosis = "PRE-PUBERAL (Crecimiento Lento)";
      colorClass = "bg-blue-500/10 text-blue-400 border-blue-500/20";
    } else if (offset >= -1.0 && offset <= 1.0) {
      diagnosis = "CIRCUM-PUBERAL (Pico Máximo)";
      colorClass = "bg-green-500/10 text-green-400 border-green-500/20";
    } else {
      diagnosis = "POST-PUBERAL (Madurez Consolidada)";
      colorClass = "bg-orange-500/10 text-orange-400 border-orange-500/20";
    }

    setResult({
      ageActual: ageDec,
      offset: Number(offset.toFixed(2)),
      phvAge: Number(phvAge.toFixed(2)),
      diagnosis,
      colorClass,
    });
  };

  // Curva de velocidad de crecimiento simplificada (Gaussiana centrada en el PHV estimado)
  const generateChartData = () => {
    if (!result) return [];
    const data = [];
    const phv = result.phvAge;
    for (let age = 8; age <= 18; age += 0.5) {
      // f(x) = a * exp(-(x-b)^2 / (2c^2))
      const velocity =
        8 * Math.exp(-Math.pow(age - phv, 2) / (2 * Math.pow(1.5, 2))) + 2;
      data.push({ age, velocity });
    }
    return data;
  };

  const chartData = useMemo(generateChartData, [result]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Card className="p-8 border-t-8 border-brand-yellow">
        <h2 className="text-3xl font-black text-white mb-8 border-b-2 border-brand-yellow pb-2 inline-block uppercase tracking-tighter">
          Evaluación de Madurez Biológica
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                  Sexo
                </label>
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-white font-bold uppercase tracking-widest text-center">
                  {athlete.sex === "M" ? "Masculino" : "Femenino"}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                  Nacimiento
                </label>
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-white font-bold text-center">
                  {format(new Date(athlete.birthDate), "dd/MM/yyyy")}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                  Fecha Eval.
                </label>
                <input
                  type="date"
                  value={evalDate}
                  onChange={(e) => setEvalDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-white font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="65"
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-white font-bold font-mono text-xl text-center"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                  Estatura Total (cm)
                </label>
                <input
                  type="number"
                  value={standingHeight}
                  onChange={(e) => setStandingHeight(e.target.value)}
                  placeholder="175"
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-white font-bold font-mono text-xl text-center"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">
                  Estatura Sentado (cm)
                </label>
                <input
                  type="number"
                  value={sittingHeight}
                  onChange={(e) => setSittingHeight(e.target.value)}
                  placeholder="92"
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-white font-bold font-mono text-xl text-center"
                />
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-500 text-xs font-bold uppercase tracking-widest">
                <AlertTriangle size={16} /> {error}
              </div>
            )}

            <button
              onClick={calculate}
              className="btn-secondary w-full py-6 text-xl tracking-[0.2em] shadow-2xl shadow-yellow-500/20"
            >
              CALCULAR DIAGNÓSTICO
            </button>
          </div>

          <div className="relative">
            {result ? (
              <div className="space-y-6 animate-in zoom-in-95 duration-500">
                <div
                  className={cn(
                    "p-6 rounded-3xl border text-center space-y-4",
                    result.colorClass,
                  )}
                >
                  <h3 className="text-sm font-black uppercase tracking-[0.3em]">
                    {result.diagnosis}
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-black/20 p-4 rounded-2xl">
                      <p className="text-[9px] uppercase font-black opacity-60">
                        Maturity Offset
                      </p>
                      <p className="text-2xl font-black font-mono">
                        {result.offset}{" "}
                        <span className="text-[10px]">años</span>
                      </p>
                    </div>
                    <div className="bg-black/20 p-4 rounded-2xl font-black">
                      <p className="text-[9px] uppercase opacity-60">
                        Edad PHV Estimada
                      </p>
                      <p className="text-2xl font-mono">
                        {result.phvAge}{" "}
                        <span className="text-[10px]">años</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-80 w-full bg-slate-950 rounded-3xl p-6 border border-white/5 relative">
                  <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4">
                    Curva de Velocidad de Crecimiento
                  </h4>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#1e293b"
                      />
                      <XAxis
                        dataKey="age"
                        stroke="#64748b"
                        fontSize={10}
                        label={{
                          value: "Edad",
                          position: "insideBottom",
                          offset: -10,
                          fill: "#64748b",
                        }}
                      />
                      <YAxis hide />
                      <Line
                        type="monotone"
                        dataKey="velocity"
                        stroke="#334155"
                        strokeWidth={2}
                        dot={false}
                      />

                      {/* Marcador del Deportista */}
                      <ReferenceDot
                        x={result.ageActual}
                        y={
                          8 *
                            Math.exp(
                              -Math.pow(result.ageActual - result.phvAge, 2) /
                                (2 * Math.pow(1.5, 2)),
                            ) +
                          2
                        }
                        r={8}
                        fill="#ef4444"
                        stroke="white"
                        strokeWidth={3}
                      />

                      {/* Línea PHV */}
                      <ReferenceLine
                        x={result.phvAge}
                        stroke="#facc15"
                        strokeDasharray="5 5"
                        label={{
                          value: "PHV",
                          position: "top",
                          fill: "#facc15",
                          fontSize: 10,
                          fontWeight: "bold",
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>

                  <button
                    onClick={() =>
                      onSave(
                        result.offset,
                        { phvAge: result.phvAge, ageActual: result.ageActual },
                        result.diagnosis,
                      )
                    }
                    className="absolute bottom-4 right-4 bg-green-500 hover:bg-green-600 text-white font-black py-4 px-8 rounded-2xl text-xs tracking-widest uppercase transition-all shadow-xl"
                  >
                    Guardar Resultados
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-slate-950/50 rounded-3xl border border-dashed border-slate-800">
                <Activity size={64} className="text-slate-800 mb-6" />
                <p className="text-slate-600 font-bold uppercase tracking-widest text-xs">
                  Completa los datos para
                  <br />
                  visualizar el análisis
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  id?: string;
  onClick?: () => void;
}> = ({ children, className, id, onClick }) => (
  <div
    id={id}
    onClick={onClick}
    className={cn(
      "sports-card border border-slate-900 bg-slate-950/50 backdrop-blur-sm",
      className,
    )}
  >
    {children}
  </div>
);

const Badge = ({
  children,
  variant = "info",
}: {
  children: React.ReactNode;
  variant?: "success" | "warning" | "danger" | "info";
}) => {
  const styles = {
    success: "bg-green-100 text-green-700",
    warning: "bg-yellow-100 text-yellow-700",
    danger: "bg-red-100 text-red-700",
    info: "bg-blue-100 text-blue-700",
  };
  return (
    <span
      className={cn(
        "px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider",
        styles[variant],
      )}
    >
      {children}
    </span>
  );
};

// --- Mock Data ---
const INITIAL_ATHLETES: Athlete[] = [
  {
    id: "1",
    name: "Diego Valdivia",
    birthDate: "2012-05-10",
    sex: "M",
    category: "Sub-15",
    position: "Central",
    injuryHistory: "Esguince tobillo der (2025)",
    observations: "Gran proyección fisica",
    createdAt: "2026-01-10T10:00:00Z",
  },
  {
    id: "2",
    name: "Sofía Martínez",
    birthDate: "2014-03-20",
    sex: "F",
    category: "Sub-13",
    position: "Armador",
    injuryHistory: "",
    observations: "Excelente coordinación",
    createdAt: "2026-01-15T11:00:00Z",
  },
  {
    id: "3",
    name: "Lucas Pardo",
    birthDate: "2011-12-05",
    sex: "M",
    category: "Sub-15",
    position: "Punta",
    injuryHistory: "",
    observations: "Jugador titular",
    createdAt: "2026-02-01T09:00:00Z",
  },
];

const INITIAL_RESULTS: TestResult[] = [
  {
    id: "r1",
    athleteId: "1",
    testId: "sj",
    date: "2026-03-01T10:00:00Z",
    value: 34,
    level: "info",
  },
  {
    id: "r2",
    athleteId: "1",
    testId: "cmj",
    date: "2026-03-01T10:15:00Z",
    value: 38,
    level: "info",
  },
  {
    id: "r3",
    athleteId: "1",
    testId: "sprint10",
    date: "2026-03-01T11:30:00Z",
    value: 2.1,
    level: "info",
  },
  {
    id: "r4",
    athleteId: "1",
    testId: "sj",
    date: "2026-05-10T10:00:00Z",
    value: 42,
    level: "success",
  },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [club, setClub] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"home" | "athletes" | "reports">(
    "home",
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(
    null,
  );
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [results, setResults] = useState<TestResult[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddingAthlete, setIsAddingAthlete] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const [customCategories, setCustomCategories] = useState<string[]>([
    "U13",
    "U15",
  ]);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // --- Auth & Data Fetching ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      setUser(authUser);
      if (authUser) {
        // Fetch profile
        try {
          const profileDoc = await getDoc(doc(db, "users", authUser.uid));
          if (profileDoc.exists()) {
            const profileData = profileDoc.data();
            setProfile(profileData);

            // Fetch club
            const clubDoc = await getDoc(doc(db, "clubs", profileData.clubId));
            if (clubDoc.exists()) {
              setClub({ id: clubDoc.id, ...clubDoc.data() });
            }
          }
        } catch (err) {
          console.error("Error fetching profile", err);
        }
      } else {
        setClub(null);
        setProfile(null);
        setAthletes([]);
        setResults([]);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Listeners for athletes and results
  useEffect(() => {
    if (!club?.id) return;

    const qAthletes = collection(db, "clubs", club.id, "athletes");
    const unsubAthletes = onSnapshot(
      qAthletes,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => {
          const item = doc.data();
          return {
            ...item,
            id: doc.id,
            createdAt: item.createdAt?.toDate?.()
              ? item.createdAt.toDate().toISOString()
              : item.createdAt,
          } as unknown as Athlete;
        });
        setAthletes(data);
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `clubs/${club.id}/athletes`,
        ),
    );

    const qResults = collection(db, "clubs", club.id, "results");
    const unsubResults = onSnapshot(
      qResults,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => {
          const item = doc.data();
          return {
            ...item,
            id: doc.id,
            date: item.date?.toDate?.()
              ? item.date.toDate().toISOString()
              : item.date,
            createdAt: item.createdAt?.toDate?.()
              ? item.createdAt.toDate().toISOString()
              : item.createdAt,
          } as unknown as TestResult;
        });
        setResults(data);
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `clubs/${club.id}/results`,
        ),
    );

    return () => {
      unsubAthletes();
      unsubResults();
    };
  }, [club?.id]);

  // --- Derived State ---
  const categories = useMemo(() => {
    const fromAthletes = athletes.map((a) => a.category);
    return Array.from(new Set([...customCategories, ...fromAthletes])).sort();
  }, [athletes, customCategories]);

  const filteredAthletes = useMemo(() => {
    let result = athletes;
    if (selectedCategory) {
      result = result.filter((a) => a.category === selectedCategory);
    }
    if (searchTerm) {
      result = result.filter((a) =>
        a.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }
    return result;
  }, [athletes, selectedCategory, searchTerm]);

  const selectedAthlete = useMemo(() => {
    return athletes.find((a) => a.id === selectedAthleteId);
  }, [athletes, selectedAthleteId]);

  const athleteResults = useMemo(() => {
    return results.filter((r) => r.athleteId === selectedAthleteId);
  }, [results, selectedAthleteId]);

  const handleExportExcel = (categoryToExport: string | null) => {
    // Filter athletes
    let targetAthletes = athletes;
    if (categoryToExport) {
      targetAthletes = athletes.filter((a) => a.category === categoryToExport);
    }

    // Sort athletes by Category and then Name
    targetAthletes = [...targetAthletes].sort((a, b) => {
      const catCompare = a.category.localeCompare(b.category);
      if (catCompare !== 0) return catCompare;
      return a.name.localeCompare(b.name);
    });

    const sep = ";";
    let csvRows: string[] = [];
    csvRows.push("sep=" + sep);
    csvRows.push("INFORME DEPORTIVAS - EVA CLUB");
    csvRows.push(`Fecha de Emisión: ${format(new Date(), "dd/MM/yyyy HH:mm")}`);
    csvRows.push(`Categoría: ${categoryToExport ? categoryToExport.toUpperCase() : "TODAS LAS CATEGORÍAS"}`);
    csvRows.push("");

    const columns = [
      "Categoría",
      "Nombre de la Deportista",
      "Fecha Nacimiento",
      "Edad",
      "Posición",
      "Estatus Biomaduración (PHV)",
      "Estatura (cm)",
      "Peso (kg)",
      "Envergadura (cm)",
      "Squat Jump (cm)",
      "Countermovement Jump (cm)",
      "Abalakov Jump (cm)",
      "Salto Horizontal (cm)",
      "Sprint 10m (s)",
      "T-Test Modificado (s)",
      "Yo-Yo IR1 (m)",
      "Historial de Lesiones",
      "Observaciones"
    ];
    csvRows.push(columns.join(sep));

    const clean = (val: any) => {
      if (val === undefined || val === null) return "";
      const str = String(val).replace(/"/g, '""');
      if (str.includes(sep) || str.includes("\n") || str.includes('"')) {
        return `"${str}"`;
      }
      return str;
    };

    const getLatestTestVal = (athleteId: string, testId: string) => {
      const athleteRes = results.filter((r) => r.athleteId === athleteId && r.testId === testId);
      if (athleteRes.length === 0) return "";
      const sorted = [...athleteRes].sort((a, b) => b.date.localeCompare(a.date));
      return sorted[0].value;
    };

    targetAthletes.forEach((athlete) => {
      const ageStr = athlete.birthDate ? String(calculateAge(athlete.birthDate)) : "--";
      const birthDateFormatted = athlete.birthDate 
        ? format(new Date(athlete.birthDate), "dd/MM/yyyy") 
        : "--";

      const talla = getLatestTestVal(athlete.id, "talla");
      const peso = getLatestTestVal(athlete.id, "peso");
      const envergadura = getLatestTestVal(athlete.id, "envergadura");
      const sj = getLatestTestVal(athlete.id, "sj");
      const cmj = getLatestTestVal(athlete.id, "cmj");
      const abalakov = getLatestTestVal(athlete.id, "abalakov");
      const horizontal = getLatestTestVal(athlete.id, "horizontal");
      const sprint = getLatestTestVal(athlete.id, "sprint10");
      const ttest = getLatestTestVal(athlete.id, "ttest");
      const yoyo = getLatestTestVal(athlete.id, "yoyo");
      
      const phvVal = getLatestTestVal(athlete.id, "phv");
      let phvStr = "";
      if (phvVal !== "") {
        const phvNumeric = Number(phvVal);
        if (phvNumeric < -1.0) {
          phvStr = `Pre-puberal (${phvNumeric.toFixed(2)})`;
        } else if (phvNumeric <= 1.0) {
          phvStr = `Circum-puberal (${phvNumeric.toFixed(2)})`;
        } else {
          phvStr = `Post-puberal (${phvNumeric.toFixed(2)})`;
        }
      }

      const row = [
        clean(athlete.category),
        clean(athlete.name),
        clean(birthDateFormatted),
        clean(ageStr),
        clean(athlete.position),
        clean(phvStr),
        clean(talla),
        clean(peso),
        clean(envergadura),
        clean(sj),
        clean(cmj),
        clean(abalakov),
        clean(horizontal),
        clean(sprint),
        clean(ttest),
        clean(yoyo),
        clean(athlete.injuryHistory),
        clean(athlete.observations)
      ];
      csvRows.push(row.join(sep));
    });

    const csvContent = "\ufeff" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    
    const categoryFilename = categoryToExport 
      ? categoryToExport.replace(/\s+/g, "_") 
      : "Todos";
    link.setAttribute(
      "download", 
      `Planilla_EVA_CLUB_${categoryFilename}_${format(new Date(), "yyyy-MM-dd")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Actions ---
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login failed", err);
    }
  };

  const handleCreateClub = async (clubName: string) => {
    if (!user) return;
    try {
      const clubId = Math.random().toString(36).substr(2, 9);
      const clubData = {
        name: clubName,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, "clubs", clubId), clubData);

      const profileData = {
        name: user.displayName || "Head Coach",
        email: user.email,
        role: "coach",
        clubId: clubId,
      };
      await setDoc(doc(db, "users", user.uid), profileData);

      setClub({ id: clubId, ...clubData });
      setProfile(profileData);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "clubs");
    }
  };

  const addAthlete = async (newAthlete: Omit<Athlete, "id" | "createdAt">) => {
    if (!club?.id) return;
    try {
      const athleteData = {
        ...newAthlete,
        clubId: club.id,
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, "clubs", club.id, "athletes"), athleteData);
      setIsAddingAthlete(false);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `clubs/${club.id}/athletes`,
      );
    }
  };

  const addResult = async (res: Omit<TestResult, "id">) => {
    if (!club?.id) return;
    try {
      const resultData = {
        ...res,
        clubId: club.id,
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, "clubs", club.id, "results"), resultData);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `clubs/${club.id}/results`,
      );
    }
  };

  // --- Views & Sub-components ---

  const AuthView = () => (
    <div className="min-h-screen bg-bg-dark flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-brand-blue/20 via-transparent to-transparent">
      <div className="max-w-md w-full space-y-10">
        <div className="text-center flex flex-col items-center justify-center">
          {/* Blue and Yellow Volleyball SVG */}
          <svg
            className="w-20 h-20 mb-6 drop-shadow-[0_10px_30px_rgba(37,99,235,0.35)] animate-pulse"
            viewBox="0 0 100 100"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Base shape mask */}
            <mask id="volleyball-mask">
              <circle cx="50" cy="50" r="45" fill="#ffffff" />
            </mask>

            <g mask="url(#volleyball-mask)">
              {/* Dark background inside ball for shadows */}
              <circle cx="50" cy="50" r="45" fill="#0b1329" />

              {/* FIVB style panel layouts using alternating blue (#2563eb) and yellow (#eab308) panels */}
              {/* Top Swirl Block - Yellow */}
              <path
                d="M50 5C30 18 30 38 50 50C70 38 70 18 50 5Z"
                fill="#eab308"
              />

              {/* Top-Right Swirl Block - Blue */}
              <path
                d="M50 5C68 18 78 5 90 27C75 35 65 50 50 50C65 38 68 18 50 5Z"
                fill="#2563eb"
              />

              {/* Right Swirl Block - Yellow */}
              <path
                d="M90 27C105 45 92 65 90 73C72 68 65 50 50 50C65 50 75 35 90 27Z"
                fill="#eab308"
              />

              {/* Bottom-Right Swirl Block - Blue */}
              <path
                d="M90 73C82 88 68 95 50 95C50 82 68 65 50 50C65 50 72 68 90 73Z"
                fill="#2563eb"
              />

              {/* Bottom Swirl Block - Yellow */}
              <path
                d="M50 95C32 95 18 88 10 73C28 68 32 82 50 95Z"
                fill="#eab308"
              />

              {/* Bottom-Left Swirl Block - Blue */}
              <path
                d="M10 73C-5 55 8 45 10 27C25 35 32 68 10 73Z"
                fill="#2563eb"
              />

              {/* Left Swirl Block - Yellow */}
              <path
                d="M10 27C18 12 32 5 50 5C32 18 30 38 50 50C35 50 25 35 10 27Z"
                fill="#eab308"
              />

              {/* Center Dynamic Highlights */}
              <path
                d="M50 5C53 18 47 38 50 50"
                fill="none"
                stroke="#090d16"
                strokeWidth="2"
              />
              <path
                d="M50 50C53 65 47 82 50 95"
                fill="none"
                stroke="#090d16"
                strokeWidth="2"
              />

              <path
                d="M10 27C28 32 45 42 50 50"
                fill="none"
                stroke="#090d16"
                strokeWidth="2.5"
              />
              <path
                d="M90 27C72 32 55 42 50 50"
                fill="none"
                stroke="#090d16"
                strokeWidth="2.5"
              />

              <path
                d="M10 73C28 68 45 58 50 50"
                fill="none"
                stroke="#090d16"
                strokeWidth="2.5"
              />
              <path
                d="M90 73C72 68 55 58 50 50"
                fill="none"
                stroke="#090d16"
                strokeWidth="2.5"
              />

              {/* Highlight/shadow overlays on the curved panels */}
              <path
                d="M50 5C55 20 55 35 50 50"
                stroke="#ffffff"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.15"
                fill="none"
              />
              <path
                d="M10 27C25 31 40 40 50 50"
                stroke="#ffffff"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.15"
                fill="none"
              />
              <path
                d="M90 73C75 69 60 59 50 50"
                stroke="#ffffff"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.15"
                fill="none"
              />
            </g>

            {/* Main Ball Outer Seams Border */}
            <circle
              cx="50"
              cy="50"
              r="45"
              stroke="#090d16"
              strokeWidth="4.5"
              fill="none"
            />
          </svg>

          <EvaClubLogo
            className="w-60 h-auto mx-auto mb-5 drop-shadow-[0_10px_40px_rgba(37,99,235,0.15)]"
            centered={true}
          />
          <p className="text-slate-300 font-light text-base tracking-[0.25em] uppercase mb-4">
            Evaluar para Desarrollar
          </p>
        </div>

        <Card className="p-10 bg-slate-900/50 backdrop-blur-3xl border-slate-800 shadow-2xl">
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-sm font-black text-brand-yellow uppercase tracking-[0.4em] mb-2">
                Comienza Ahora
              </h2>
              <p className="text-slate-400 text-sm">
                Ingresa como entrenador para gestionar tu equipo
              </p>
            </div>

            <button
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-4 bg-white text-slate-900 px-8 py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-brand-yellow hover:scale-[1.02] active:scale-95 transition-all shadow-xl"
            >
              <img
                src="https://www.google.com/favicon.ico"
                className="w-5 h-5"
                alt="Google"
              />
              Ingresar con Google
            </button>

            <div className="flex items-center gap-4 py-2">
              <div className="flex-1 h-[1px] bg-slate-800" />
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                o
              </span>
              <div className="flex-1 h-[1px] bg-slate-800" />
            </div>

            <p className="text-[10px] text-center text-slate-500 font-bold leading-relaxed px-4">
              Al ingresar aceptas los términos de uso y políticas de privacidad
              de EvaClub Pro Performance.
            </p>
          </div>
        </Card>

        <div className="flex justify-center gap-12 text-slate-600 font-black text-[9px] uppercase tracking-[0.3em]">
          <span className="flex items-center gap-2">
            <Sparkles size={12} /> IA Potenciada
          </span>
          <span className="flex items-center gap-2">
            <Users size={12} /> Multi-Club
          </span>
        </div>
      </div>
    </div>
  );

  const OnboardingView = () => (
    <div className="min-h-screen bg-bg-dark flex items-center justify-center p-6 overflow-hidden relative">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-brand-blue/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-xl w-full relative">
        <div className="mb-12">
          <Badge variant="info">Configuración Inicial</Badge>
          <h1 className="text-5xl font-black text-white italic tracking-tighter mt-6 uppercase leading-none">
            Crea tu <br />
            <span className="text-brand-yellow">Club Deportivo</span>
          </h1>
          <p className="text-slate-400 mt-4 text-lg">
            Define la identidad de tu academia para comenzar a registrar
            atletas.
          </p>
        </div>

        <Card className="p-12 border-brand-yellow/30 bg-slate-900 shadow-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = new FormData(e.currentTarget).get(
                "clubName",
              ) as string;
              handleCreateClub(name);
            }}
            className="space-y-8"
          >
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 block">
                Nombre del Club / Academia
              </label>
              <input
                required
                name="clubName"
                placeholder="Ej: Titans Voley Club"
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-3xl px-8 py-6 text-2xl font-black text-white focus:border-brand-blue outline-none transition-all placeholder:text-slate-800"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 block">
                Ubicación (Opcional)
              </label>
              <input
                placeholder="Ej: Santiago, Chile"
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-3xl px-8 py-5 text-lg font-bold text-white focus:border-brand-blue outline-none transition-all placeholder:text-slate-800"
              />
            </div>

            <button
              type="submit"
              className="w-full btn-secondary py-8 text-lg font-black tracking-[0.3em] shadow-2xl shadow-yellow-500/20"
            >
              CONFIGURAR CLUB{" "}
              <ArrowRight className="inline-block ml-4" size={24} />
            </button>
          </form>
        </Card>

        <div className="mt-12 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border border-white/10">
              <img
                src={user?.photoURL || ""}
                alt="user"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                Entrenador
              </p>
              <p className="text-xs font-bold text-white">
                {user?.displayName}
              </p>
            </div>
          </div>
          <button
            onClick={() => auth.signOut()}
            className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:text-red-400"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    </div>
  );

  const HomeView = ({
    categories,
    athletes,
    results,
    onCategorySelect,
    onQuickAdd,
    onAddCategory,
  }: {
    categories: string[];
    athletes: Athlete[];
    results: TestResult[];
    onCategorySelect: (cat: string) => void;
    onQuickAdd: () => void;
    onAddCategory: () => void;
  }) => (
    <div className="space-y-6 md:space-y-10 animate-in fade-in duration-700">
      <header className="flex justify-between items-end gap-1 sm:gap-4 flex-wrap sm:flex-nowrap">
        <div>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight italic mb-1 uppercase">
            Categorías
          </h1>
          <p className="text-[11px] sm:text-xs md:text-sm text-slate-400 font-medium">
            Gestión por divisiones del club
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto mt-3 sm:mt-0">
          <button
            onClick={() => handleExportExcel(null)}
            className="flex items-center justify-center gap-1.5 sm:gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 px-3 py-2 text-xs md:px-5 md:py-2.5 rounded-xl transition-all font-black uppercase tracking-widest text-[9px] md:text-[10px] w-1/2 sm:w-auto"
          >
            <Download size={14} />
            <span>Exportar Excel</span>
          </button>
          <button
            onClick={onAddCategory}
            className="btn-primary flex items-center justify-center gap-1 sm:gap-2 bg-white/5 border-white/10 text-brand-yellow hover:bg-white/10 px-3 py-2 text-xs md:px-5 md:py-2.5 w-1/2 sm:w-auto"
          >
            <Plus size={16} />
            <span className="font-black text-[9px] md:text-[10px] tracking-widest uppercase">
              Nueva Categoría
            </span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:grid-cols-2">
        {categories.map((cat) => {
          const count = athletes.filter((a) => a.category === cat).length;
          return (
            <Card
              key={cat}
              className="p-4 sm:p-6 lg:p-8 cursor-pointer hover:bg-slate-900 border-l-4 sm:border-l-8 border-l-brand-blue group transition-all"
              onClick={() => onCategorySelect(cat)}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-brand-blue/10 flex items-center justify-center">
                  <Users className="text-brand-blue" size={20} />
                </div>
                <Badge variant="info">{count} Jugadoras</Badge>
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white group-hover:text-brand-yellow transition-colors truncate">
                {cat}
              </h2>
              <div className="mt-4 flex items-center text-slate-500 group-hover:text-white transition-colors">
                <span className="text-[9px] font-black uppercase tracking-widest">
                  Ver Jugadoras
                </span>
                <ChevronRight
                  size={16}
                  className="ml-1 group-hover:translate-x-1 transition-transform"
                />
              </div>
            </Card>
          );
        })}

        {/* Empty State / Add Card */}
        <div
          onClick={onAddCategory}
          className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border-2 border-dashed border-slate-800 hover:border-brand-yellow/50 hover:bg-white/[0.02] transition-all cursor-pointer flex flex-col items-center justify-center text-center group min-h-[140px]"
        >
          <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
            <Plus
              className="text-slate-500 group-hover:text-brand-yellow"
              size={20}
            />
          </div>
          <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest group-hover:text-slate-400 transition-colors">
            Crear Categoría
          </p>
        </div>
      </div>

      <section className="pt-6 md:pt-10 border-t border-slate-900">
        <h2 className="text-sm sm:text-lg font-black text-white mb-4 uppercase tracking-widest">
          Accesos Rápidos
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card className="p-4 sm:p-6 lg:p-8 bg-slate-900/40 flex sm:flex-col items-center gap-4 sm:gap-0 justify-between sm:justify-center text-left sm:text-center border-dashed border-2 border-slate-800">
            <div className="flex sm:flex-col items-center gap-3 sm:gap-0 sm:text-center">
              <div className="w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-brand-yellow/10 flex items-center justify-center sm:mb-4 shrink-0">
                <Plus className="text-brand-yellow" size={20} />
              </div>
              <div>
                <h3 className="text-white font-black text-sm sm:text-xl uppercase">
                  NUEVA JUGADORA
                </h3>
                <p className="text-[10px] text-slate-500 hidden sm:block sm:mb-6 px-10">
                  Registra un nuevo perfil en la base de datos del club
                </p>
              </div>
            </div>
            <button
              onClick={onQuickAdd}
              className="btn-secondary py-2 px-4 sm:py-2.5 sm:px-5 text-xs sm:w-full"
            >
              REGISTRAR
            </button>
          </Card>
          <Card className="p-4 sm:p-6 lg:p-8 bg-slate-900/40 flex sm:flex-col items-center gap-4 sm:gap-0 justify-between sm:justify-center text-left sm:text-center border-slate-800 border">
            <div className="flex sm:flex-col items-center gap-3 sm:gap-0 sm:text-center">
              <div className="w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-brand-blue/10 flex items-center justify-center sm:mb-4 shrink-0">
                <Activity className="text-brand-blue" size={20} />
              </div>
              <div>
                <h3 className="text-white font-black text-sm sm:text-xl uppercase">
                  CENTRO EVALUACIÓN
                </h3>
                <p className="text-[10px] text-slate-500 hidden sm:block sm:mb-6 px-10">
                  Selecciona una jugadora desde el squad para iniciar una prueba
                </p>
              </div>
            </div>
            <button
              onClick={() => onCategorySelect("")}
              className="btn-primary py-2 px-4 sm:py-2.5 sm:px-5 text-xs sm:w-full"
            >
              IR AL SQUAD
            </button>
          </Card>
        </div>
      </section>
    </div>
  );

  const AthleteList = ({
    athletes,
    category,
    searchTerm,
    onSearchChange,
    onAthleteSelect,
    onBack,
  }: {
    athletes: Athlete[];
    category: string | null;
    searchTerm: string;
    onSearchChange: (val: string) => void;
    onAthleteSelect: (id: string) => void;
    onBack: () => void;
  }) => (
    <div className="space-y-6 md:space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 hover:bg-white/5 rounded-xl text-brand-yellow transition-colors"
          >
            <ChevronRight className="rotate-180" size={20} />
          </button>
          <div>
            <h1 className="text-lg sm:text-2xl md:text-3xl lg:text-4xl font-black text-white uppercase truncate max-w-[240px] sm:max-w-none">
              {category || "SQUAD COMPLETO"}
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-400 font-medium">
              Listado de jugadoras activas
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              size={16}
            />
            <input
              type="text"
              placeholder="Buscar jugadora..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9 pr-4 py-2 sm:py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-white focus:ring-2 focus:ring-brand-blue/50 w-full"
            />
          </div>
          <button
            onClick={() => handleExportExcel(category)}
            className="flex items-center justify-center gap-1.5 sm:gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 px-3 py-2 text-xs sm:py-2.5 rounded-xl transition-all font-black uppercase tracking-widest text-[9px] md:text-[10px]"
          >
            <Download size={14} />
            <span>Exportar Excel</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {athletes.map((athlete) => (
            <motion.div
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key={athlete.id}
            >
              <Card
                className="p-4 sm:p-6 hover:bg-slate-900 transition-all cursor-pointer group hover:border-brand-yellow/50 border-t-4 border-t-slate-800"
                onClick={() => onAthleteSelect(athlete.id)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-blue to-blue-800 flex items-center justify-center font-black text-white text-base sm:text-xl shadow-xl shadow-blue-500/10 shrink-0">
                    {athlete.name[0]}
                  </div>
                  <Badge variant="info">{athlete.position}</Badge>
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-brand-yellow transition-colors truncate">
                    {athlete.name}
                  </h3>
                  <p className="text-slate-400 font-medium mb-4 uppercase text-[9px] sm:text-[10px] tracking-widest">
                    {calculateAge(athlete.birthDate)} años
                  </p>

                  <div className="grid grid-cols-2 gap-2 border-t border-slate-800/60 pt-4">
                    <div>
                      <p className="text-slate-500 font-bold uppercase text-[9px] sm:text-[10px] tracking-widest mb-0.5 font-mono">
                        {athlete.sex === "M" ? "MASC" : "FEM"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[11px] sm:text-xs font-bold text-white">
                        {athlete.category}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );

  const getTestScore = (testId: string, value: number): number => {
    const test = TEST_DEFINITIONS.find((t) => t.id === testId);
    if (!test) return 50;

    const index = test.interpretationRules.findIndex(
      (r) => value >= r.min && value < r.max,
    );
    if (index === -1) {
      const lastRule =
        test.interpretationRules[test.interpretationRules.length - 1];
      if (value >= lastRule.max) return 100;
      return 30;
    }

    const totalRules = test.interpretationRules.length;
    if (totalRules <= 1) return 100;

    const percentage = (index / (totalRules - 1)) * 60 + 40; // scales between 40 and 100
    return Math.round(percentage);
  };

  // --- Custom Categorization Matrix and 4-Section Report Generator ---
  const generateStructuredReport = (
    athlete: Athlete,
    sessionResults: any[],
    allAthleteRes: any[],
  ) => {
    const calculateAge = (birthDate: string) => {
      const today = new Date();
      const birth = new Date(birthDate);
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      return age;
    };

    const age = calculateAge(athlete.birthDate);
    const isFem = athlete.sex === "F";

    const getValue = (testId: string) => {
      // 1. Check inside current sessionResults
      const current = sessionResults.find((r) => r.testId === testId);
      if (current) return current.value;
      // 2. Check historically across all athlete records
      const sorted = [...allAthleteRes]
        .filter((r) => r.testId === testId)
        .sort((a, b) => b.date.localeCompare(a.date));
      if (sorted.length > 0) return sorted[0].value;
      return null;
    };

    // Helper functions for biological ranges
    const getPercentageStature = (offset: number, isFem: boolean) => {
      if (isFem) {
        if (offset <= -1.5) return 82.0;
        if (offset <= -1.0) return 86.0;
        if (offset <= -0.5) return 89.0;
        if (offset <= 0.0) return 92.0;
        if (offset <= 0.5) return 96.0;
        if (offset <= 1.0) return 98.0;
        return 99.5;
      } else {
        if (offset <= -1.5) return 80.0;
        if (offset <= -1.0) return 84.0;
        if (offset <= -0.5) return 87.0;
        if (offset <= 0.0) return 90.0;
        if (offset <= 0.5) return 93.0;
        if (offset <= 1.0) return 96.0;
        return 98.5;
      }
    };

    const getPercentageStatureFallback = (age: number, isFem: boolean) => {
      const ageClamped = Math.max(10, Math.min(15, age));
      if (isFem) {
        const table: Record<number, number> = { 10: 84.0, 11: 88.0, 12: 92.0, 13: 96.0, 14: 98.0, 15: 99.0 };
        return table[ageClamped];
      } else {
        const table: Record<number, number> = { 10: 78.0, 11: 81.0, 12: 84.0, 13: 87.0, 14: 91.0, 15: 95.0 };
        return table[ageClamped];
      }
    };

    const getImcPercentileLabel = (imc: number, age: number, isFem: boolean) => {
      // CDC bmi-for-age percentiles for Niñas and Niños 10-15
      let p5 = 14.5;
      let p85 = 21.5;
      let p95 = 25.0;

      if (isFem) {
        if (age <= 10) { p5 = 14.0; p85 = 20.0; p95 = 23.0; }
        else if (age === 11) { p5 = 14.4; p85 = 20.9; p95 = 24.1; }
        else if (age === 12) { p5 = 14.8; p85 = 21.7; p95 = 25.2; }
        else if (age === 13) { p5 = 15.3; p85 = 22.5; p95 = 26.2; }
        else if (age === 14) { p5 = 15.8; p85 = 23.3; p95 = 27.2; }
        else { p5 = 16.3; p85 = 24.0; p95 = 28.1; } // 15y+
      } else {
        if (age <= 10) { p5 = 14.2; p85 = 19.4; p95 = 22.1; }
        else if (age === 11) { p5 = 14.6; p85 = 20.2; p95 = 23.2; }
        else if (age === 12) { p5 = 15.0; p85 = 21.0; p95 = 24.2; }
        else if (age === 13) { p5 = 15.5; p85 = 21.8; p95 = 25.1; }
        else if (age === 14) { p5 = 16.0; p85 = 22.6; p95 = 26.0; }
        else { p5 = 16.5; p85 = 23.4; p95 = 26.8; } // 15y+
      }

      if (imc < p5) return { label: "Bajo peso", level: "warning" as const, desc: "El peso corporal se encuentra por debajo de los valores esperados para su edad y estatura. Se recomienda complementar la evaluación con seguimiento nutricional." };
      if (imc < p85) return { label: "Normopeso", level: "success" as const, desc: "La relación entre peso y estatura se encuentra dentro de los rangos esperados para su edad. No se observan indicadores de riesgo asociados al estado nutricional." };
      if (imc < p95) return { label: "Sobrepeso", level: "warning" as const, desc: "El peso corporal supera los valores esperados para su talla y edad. Es recomendable realizar seguimiento nutricional y promover hábitos de actividad física regulares." };
      return { label: "Obesidad", level: "danger" as const, desc: "El peso corporal supera significativamente los valores esperados. Requiere seguimiento clínico e intervenciones nutricionales especializadas." };
    };

    const getEstaturaClassification = (talla: number, age: number, isFem: boolean) => {
      let media = 150;
      const ageClamped = Math.max(10, Math.min(15, age));
      if (isFem) {
        const table: Record<number, number> = { 10: 138, 11: 145, 12: 152, 13: 157, 14: 160, 15: 162 };
        media = table[ageClamped];
      } else {
        const table: Record<number, number> = { 10: 139, 11: 144, 12: 149, 13: 156, 14: 164, 15: 170 };
        media = table[ageClamped];
      }
      const de = isFem ? 6.0 : 7.0;
      const diff = (talla - media) / de;
      if (diff > 1.0) {
        return { label: "Superior", level: "info" as const, desc: `Estatura superior al promedio de referencia para su edad y sexo (Media: ${media} cm).` };
      } else if (diff < -1.0) {
        return { label: "Inferior", level: "warning" as const, desc: `Estatura inferior al promedio de referencia para su edad y sexo (Media: ${media} cm).` };
      } else {
        return { label: "Promedio", level: "success" as const, desc: `Estatura promedio esperable para su grupo etario de referencia (Media: ${media} cm).` };
      }
    };

    const getPesoClassification = (peso: number, age: number, isFem: boolean) => {
      const ageClamped = Math.max(10, Math.min(15, age));
      let media = 40;
      let de = 7.0;
      if (isFem) {
        const tableMedia: Record<number, number> = { 10: 34, 11: 39, 12: 44, 13: 49, 14: 53, 15: 56 };
        const tableDe: Record<number, number> = { 10: 5.0, 11: 6.0, 12: 7.0, 13: 8.0, 14: 8.5, 15: 9.0 };
        media = tableMedia[ageClamped];
        de = tableDe[ageClamped];
      } else {
        const tableMedia: Record<number, number> = { 10: 35, 11: 39, 12: 43, 13: 48, 14: 56, 15: 62 };
        const tableDe: Record<number, number> = { 10: 6.0, 11: 7.0, 12: 8.0, 13: 9.0, 14: 10.0, 15: 11.0 };
        media = tableMedia[ageClamped];
        de = tableDe[ageClamped];
      }
      const diff = (peso - media) / de;
      if (diff > 1.0) {
        return { label: "Superior", level: "info" as const, desc: "El peso corporal supera la media para su edad. Debe interpretarse junto al IMC y la composición corporal." };
      } else if (diff < -1.0) {
        return { label: "Inferior", level: "warning" as const, desc: "El peso corporal está por debajo de la media para su edad. Debe interpretarse junto al IMC y la maduración biológica." };
      } else {
        return { label: "Promedio", level: "success" as const, desc: "El peso corporal se encuentra dentro de los valores esperados para su edad." };
      }
    };

    // 1. Phv
    const phvVal = getValue("phv");
    let phvLabel = "No registrado";
    let phvLevel: "info" | "warning" | "success" | "danger" = "info";
    let phvDesc = "Registra los datos de estatura, peso y altura sentado para calcular el PHV.";
    if (phvVal !== null) {
      if (phvVal < -1.0) {
        phvLabel = "Pre-puberal";
        phvLevel = "info";
        phvDesc = "La deportista aún no alcanza su pico máximo de crecimiento (Crecimiento Lento). Es una etapa ideal para desarrollar coordinación, técnica y habilidades motrices fundamentales.";
      } else if (phvVal <= 1.0) {
        phvLabel = "Circum-puberal";
        phvLevel = "warning";
        phvDesc = "La deportista se encuentra próxima o en el periodo de crecimiento acelerado (Pico Máximo). Se recomienda monitorear cambios antropométricos, evitar sobrecargas de alto impacto axial; enfatizar autocargas, técnica perfecta y core.";
      } else {
        phvLabel = "Post-puberal";
        phvLevel = "success";
        phvDesc = "La deportista ha superado el pico de crecimiento acelerado (Madurez Consolidada). Existe una mayor ventana para el desarrollo de fuerza, potencia muscular e hipertrofia.";
      }
    }

    // Estatura
    const tallaVal = getValue("talla");
    let tallaLabel = "No registrado";
    let tallaLevel: "info" | "warning" | "success" | "danger" = "info";
    let tallaDesc = "No se ha registrado medición de estatura.";
    if (tallaVal !== null) {
      const resp = getEstaturaClassification(tallaVal, age, isFem);
      tallaLabel = resp.label;
      tallaLevel = resp.level;
      tallaDesc = resp.desc;
    }

    // Peso
    const pesoVal = getValue("peso");
    let pesoLabel = "No registrado";
    let pesoLevel: "info" | "warning" | "success" | "danger" = "info";
    let pesoDesc = "No se ha registrado medición de peso corporal.";
    if (pesoVal !== null) {
      const resp = getPesoClassification(pesoVal, age, isFem);
      pesoLabel = resp.label;
      pesoLevel = resp.level;
      pesoDesc = resp.desc;
    }

    // IMC
    let imcVal: number | null = null;
    let imcLabel = "No registrado";
    let imcLevel: "info" | "warning" | "success" | "danger" = "info";
    let imcDesc = "Se autocalcula automáticamente a partir de estatura y peso corporal total.";
    if (tallaVal !== null && pesoVal !== null) {
      imcVal = pesoVal / Math.pow(tallaVal / 100, 2);
      const resp = getImcPercentileLabel(imcVal, age, isFem);
      imcLabel = resp.label;
      imcLevel = resp.level;
      imcDesc = resp.desc;
    }

    // Envergadura
    const envVal = getValue("envergadura");
    let envLabel = "No registrado";
    let envLevel: "info" | "warning" | "success" | "danger" = "info";
    let envDesc = "Determina el alcance horizontal total y el potencial estructural específico de voleibol.";
    let envRatio = "1.00";
    if (envVal !== null && tallaVal !== null) {
      const ratio = envVal / tallaVal;
      envRatio = ratio.toFixed(2);
      if (ratio < 0.98) {
        envLabel = "Inferior";
        envLevel = "warning";
        envDesc = `La proporción de envergadura es inferior a la estatura total (Ratio: ${envRatio}).`;
      } else if (ratio <= 1.02) {
        envLabel = "Promedio";
        envLevel = "success";
        envDesc = `Proporción estándar y equilibrada esperable (Ratio: ${envRatio}).`;
      } else if (ratio <= 1.05) {
        envLabel = "Ventajosa";
        envLevel = "success";
        envDesc = "La relación entre envergadura y estatura favorece acciones de bloqueo, alcance y cobertura defensiva.";
      } else {
        envLabel = "Muy ventajosa";
        envLevel = "success";
        envDesc = "La relación entre envergadura y estatura favorece altamente acciones de bloqueo, alcance y cobertura defensiva.";
      }
    }

    // Physical Capacities
    // SJ
    const sjVal = getValue("sj");
    let sjLabel = "No registrado";
    let sjLevel: "info" | "warning" | "success" | "danger" = "info";
    let sjDesc = "Fuerza explosiva concéntrica del tren inferior.";
    if (sjVal !== null) {
      if (sjVal < 20) {
        sjLabel = "Bajo";
        sjLevel = "danger";
        sjDesc = "Se observa una limitada capacidad de producción de fuerza explosiva desde posición estática. Se recomienda fortalecer la musculatura extensora de miembros inferiores.";
      } else if (sjVal <= 25) {
        sjLabel = "Promedio";
        sjLevel = "warning";
        sjDesc = "Nivel estándar para etapas formativas. Permite despegues dinámicos regulares.";
      } else if (sjVal <= 30) {
        sjLabel = "Bueno";
        sjLevel = "info";
        sjDesc = "Adecuada fuerza concéntrica del tren inferior.";
      } else {
        sjLabel = "Excelente";
        sjLevel = "success";
        sjDesc = "Excelente reclutamiento neuromuscular y gran capacidad de despegue vertical.";
      }
    }

    // CMJ
    const cmjVal = getValue("cmj");
    let cmjLabel = "No registrado";
    let cmjLevel: "info" | "warning" | "success" | "danger" = "info";
    let cmjDesc = "Reactividad elástica biológica utilizando el ciclo de estiramiento y acortamiento rápido (CEA).";
    if (cmjVal !== null) {
      if (cmjVal < 22) {
        cmjLabel = "Bajo";
        cmjLevel = "danger";
        cmjDesc = "La utilización del ciclo estiramiento-acortamiento presenta margen de mejora. Se recomienda incorporar saltos reactivos y ejercicios pliométricos progresivos.";
      } else if (cmjVal <= 28) {
        cmjLabel = "Promedio";
        cmjLevel = "warning";
        cmjDesc = "Eficiencia elástica regular.";
      } else if (cmjVal <= 34) {
        cmjLabel = "Bueno";
        cmjLevel = "info";
        cmjDesc = "Sólida reactividad y buena transición excéntrica-concéntrica.";
      } else {
        cmjLabel = "Excelente";
        cmjLevel = "success";
        cmjDesc = "Nivel de reactividad tendinosa muscular sobresaliente.";
      }
    }

    // AJ (Abalakov)
    const abalakovVal = getValue("abalakov");
    let abalakovLabel = "No registrado";
    let abalakovLevel: "info" | "warning" | "success" | "danger" = "info";
    let abalakovDesc = "Coordinación motora de brazos junto a miembros inferiores para ganancia de salto.";
    if (abalakovVal !== null) {
      if (abalakovVal < 25) {
        abalakovLabel = "Bajo";
        abalakovLevel = "danger";
        abalakovDesc = "Existe una utilización limitada de la coordinación entre miembros superiores e inferiores durante el salto. Se recomienda trabajo técnico específico de impulsión.";
      } else if (abalakovVal <= 32) {
        abalakovLabel = "Promedio";
        abalakovLevel = "warning";
        abalakovDesc = "Coordinación biomecánica motriz estándar.";
      } else if (abalakovVal <= 38) {
        abalakovLabel = "Bueno";
        abalakovLevel = "info";
        abalakovDesc = "Buen aprovechamiento y sincronización de cadena cinética.";
      } else {
        abalakovLabel = "Excelente";
        abalakovLevel = "success";
        abalakovDesc = "Optima transferencia técnica del braceo para salto de red.";
      }
    }

    // Salto Horizontal
    const horizVal = getValue("horizontal");
    let horizLabel = "No registrado";
    let horizLevel: "info" | "warning" | "success" | "danger" = "info";
    let horizDesc = "Fuerza explosiva horizontal e impulso dinámico de avance.";
    if (horizVal !== null) {
      const valInCm = horizVal < 10 ? horizVal * 100 : horizVal;
      if (valInCm < 140) {
        horizLabel = "Bajo";
        horizLevel = "danger";
        horizDesc = "La fuerza explosiva horizontal se encuentra por debajo de los valores esperados para su grupo etario. Se recomienda trabajo de aceleración y potencia horizontal.";
      } else if (valInCm <= 170) {
        horizLabel = "Promedio";
        horizLevel = "warning";
        horizDesc = "Nivel medio de transferencia de fuerza horizontal.";
      } else if (valInCm <= 200) {
        horizLabel = "Bueno";
        horizLevel = "info";
        horizDesc = "Buena potencia traslacional y estabilidad en aterrizaje.";
      } else {
        horizLabel = "Excelente";
        horizLevel = "success";
        horizDesc = "Excelente empuje de cadera y potencia muscular horizontal.";
      }
    }

    // Sprint 10m
    const sprintVal = getValue("sprint10");
    let sprintLabel = "No registrado";
    let sprintLevel: "info" | "warning" | "success" | "danger" = "info";
    let sprintDesc = "Aceleración y tiempo de reacción lineal estático puro.";
    if (sprintVal !== null) {
      if (sprintVal > 2.40) {
        sprintLabel = "Bajo";
        sprintLevel = "danger";
        sprintDesc = "Aceleración inicial baja. Requiere trabajo específico de potencia de metatarso.";
      } else if (sprintVal >= 2.20) {
        sprintLabel = "Promedio";
        sprintLevel = "warning";
        sprintDesc = "La aceleración inicial se encuentra dentro de los valores esperados para su edad y nivel deportivo.";
      } else if (sprintVal >= 2.00) {
        sprintLabel = "Bueno";
        sprintLevel = "info";
        sprintDesc = "Buena tasa de aceleración reactiva y salida veloz.";
      } else {
        sprintLabel = "Excelente";
        sprintLevel = "success";
        sprintDesc = "Excelente arranque explosivo de primer nivel.";
      }
    }

    // T-Test
    const ttestVal = getValue("ttest");
    let ttestLabel = "No registrado";
    let ttestLevel: "info" | "warning" | "success" | "danger" = "info";
    let ttestDesc = "Agilidad multidireccional, frenado excéntrico y control espacial.";
    if (ttestVal !== null) {
      if (ttestVal > 10.0) {
        ttestLabel = "Bajo";
        ttestLevel = "danger";
        ttestDesc = "Dificultad de desaceleración y cambio de perfil lateral coordinado.";
      } else if (ttestVal >= 9.0) {
        ttestLabel = "Promedio";
        ttestLevel = "warning";
        ttestDesc = "Agilidad y rapidez coordinada en rangos esperados para su categoría.";
      } else if (ttestVal >= 8.0) {
        ttestLabel = "Bueno";
        ttestLevel = "info";
        ttestDesc = "Presenta una adecuada capacidad para acelerar, desacelerar y cambiar de dirección manteniendo control corporal.";
      } else {
        ttestLabel = "Excelente";
        ttestLevel = "success";
        ttestDesc = "Demuestra un alto nivel de agilidad multidireccional y eficiencia neuromuscular durante desplazamientos complejos.";
      }
    }

    // Yo-Yo
    const yoyoVal = getValue("yoyo");
    let yoyoLabel = "No registrado";
    let yoyoLevel: "info" | "warning" | "success" | "danger" = "info";
    let yoyoDesc = "Resistencia funcional intermitente aeróbica.";
    if (yoyoVal !== null) {
      if (yoyoVal < 360) {
        yoyoLabel = "Bajo";
        yoyoLevel = "danger";
        yoyoDesc = "Capacidad aeróbica funcional limitada bajo fatiga intermitente.";
      } else if (yoyoVal <= 720) {
        yoyoLabel = "Promedio";
        yoyoLevel = "warning";
        yoyoDesc = "La capacidad aeróbica funcional permite sostener esfuerzos intermitentes habituales durante la práctica deportiva.";
      } else if (yoyoVal <= 1040) {
        yoyoLabel = "Bueno";
        yoyoLevel = "info";
        yoyoDesc = "Excelente base de tolerancia aeróbica funcional para partidos intensos.";
      } else {
        yoyoLabel = "Excelente";
        yoyoLevel = "success";
        yoyoDesc = "Formidable nivel cardiorespiratorio y velocidad de recuperación extrema.";
      }
    }

    // Index of arm coordination (Índice de Brazos - IEB)
    let iebRatio = "0.0";
    let iebLabel = "No registrado";
    let iebLevel: "info" | "warning" | "success" | "danger" = "info";
    let iebDesc = "Mide la ganancia porcentual del salto con brazos (Abalakov) respecto al salto con rodillas (SJ).";
    if (abalakovVal !== null && sjVal !== null && sjVal > 0) {
      const ratio = ((abalakovVal - sjVal) / sjVal) * 100;
      iebRatio = ratio.toFixed(1);
      if (ratio < 10) {
        iebLabel = "Bajo";
        iebLevel = "warning";
        iebDesc = `Aporte limitado del braceo (${iebRatio}%). Falta coordinación motriz o fuerza de hombros.`;
      } else if (ratio <= 20) {
        iebLabel = "Promedio";
        iebLevel = "success";
        iebDesc = `Aporte de braceo estándar ideal (${iebRatio}%). Buena eficiencia técnica coordinativa general.`;
      } else {
        iebLabel = "Excelente";
        iebLevel = "success";
        iebDesc = `Excelente transferencia coordinativa del tren superior (${iebRatio}%). Excelente contribución coordinativa del braceo durante el salto.`;
      }
    }

    // Volleyball Projection calculations
    let tallaProyectadaStr = "No registrado";
    if (tallaVal !== null) {
      const pct = phvVal !== null ? getPercentageStature(phvVal, isFem) : getPercentageStatureFallback(age, isFem);
      const projected = (tallaVal / pct) * 100;
      tallaProyectadaStr = `${projected.toFixed(1)} cm`;
    }

    let alcanceSinSaltoStr = "No registrado";
    let alcanceBlockStr = "No registrado";
    let alcanceSpikeStr = "No registrado";
    if (tallaVal !== null) {
      const standingReach = Math.round(tallaVal * 1.33);
      alcanceSinSaltoStr = `${standingReach} cm`;
      if (cmjVal !== null) {
        alcanceBlockStr = `${standingReach + Math.round(cmjVal)} cm`;
      }
      if (abalakovVal !== null) {
        alcanceSpikeStr = `${standingReach + Math.round(abalakovVal)} cm`;
      }
    }

    // Structured Groups for clean display
    const anthropometric = {
      talla: { val: tallaVal, label: tallaLabel, desc: tallaDesc, level: tallaLevel },
      peso: { val: pesoVal, label: pesoLabel, desc: pesoDesc, level: pesoLevel },
      imc: { val: imcVal, label: imcLabel, desc: imcDesc, level: imcLevel },
      envergadura: { val: envVal, label: envLabel, desc: envDesc, level: envLevel, ratio: envRatio },
      phv: { val: phvVal, label: phvLabel, desc: phvDesc, level: phvLevel },
    };

    const physicalCapacities = {
      sj: { val: sjVal, label: sjLabel, desc: sjDesc, level: sjLevel },
      cmj: { val: cmjVal, label: cmjLabel, desc: cmjDesc, level: cmjLevel },
      abalakov: { val: abalakovVal, label: abalakovLabel, desc: abalakovDesc, level: abalakovLevel },
      horizontal: { val: horizVal, label: horizLabel, desc: horizDesc, level: horizLevel },
      sprint: { val: sprintVal, label: sprintLabel, desc: sprintDesc, level: sprintLevel },
      ttest: { val: ttestVal, label: ttestLabel, desc: ttestDesc, level: ttestLevel },
      yoyo: { val: yoyoVal, label: yoyoLabel, desc: yoyoDesc, level: yoyoLevel },
      ieb: { val: abalakovVal, label: iebLabel, desc: iebDesc, level: iebLevel, ratio: iebRatio },
    };

    const volleyballProjection = {
      tallaProyectada: tallaProyectadaStr,
      envergaduraRatioLabel: envLabel,
      envergaduraDesc: envDesc,
      alcanceSinSalto: alcanceSinSaltoStr,
      alcanceBlock: alcanceBlockStr,
      alcanceSpike: alcanceSpikeStr,
      maduracionBiologicaLabel: phvLabel,
      maduracionBiologicaDesc: phvDesc,
    };

    // Calculate General Profile Dominant
    let overallDiagnostics = "";
    let perfilDominanteLabel = "En evaluación";

    if (sjVal !== null && cmjVal !== null && abalakovVal !== null) {
      const speedPowerIndex = (abalakovVal + cmjVal + sjVal) / 3;
      if (speedPowerIndex > 32) {
        perfilDominanteLabel = "Potencia Explosiva Reactiva";
        overallDiagnostics += "Elevada tasa de potencia dinámica elástica reactiva, clave para la ventaja de impacto y alcance vertical continuo en red. ";
      } else {
        perfilDominanteLabel = "Perfil Coordinativo Técnico";
        overallDiagnostics += "Mayor acento en la técnica y control del centro de gravedad. Se beneficia de un trabajo coordinado en el braceo. ";
      }
    }

    if (ttestVal !== null && ttestVal < 9.0) {
      perfilDominanteLabel = "Perfil Ágil Reactivo";
      overallDiagnostics += "Excelente velocidad de pies para respuestas defensivas tridimensionales complejas. ";
    }

    if (perfilDominanteLabel === "En evaluación") {
      perfilDominanteLabel = "Perfil Físico Equilibrado";
      overallDiagnostics = "Presenta un equilibrio inicial con adaptaciones generales progresivas.";
    }

    // Estilo de Maduración
    let estatusMadurativoLabel = "Maduración en Proceso";
    let estatusMadurativoDesc = "Estatus de maduración biológica habitual.";
    if (phvVal !== null) {
      estatusMadurativoLabel = phvLabel;
      estatusMadurativoDesc = phvDesc;
    }

    // Alerts
    const alerts: { type: string; message: string }[] = [];

    // 1. Asymmetries & Risk Checks
    if (cmjVal !== null && sjVal !== null) {
      const elasticIndex = ((cmjVal - sjVal) / sjVal) * 100;
      if (elasticIndex < 5) {
        alerts.push({
          type: "mobility",
          message: `Índice de elasticidad bajo (${elasticIndex.toFixed(1)}%). La jugadora no está logrando amortiguar o transferir de forma elástica la fuerza de frenado excéntrico en red, recargando biomecánicamente el tendón rotuliano.`,
        });
      }
    }

    if (yoyoVal !== null && yoyoVal < 360) {
      alerts.push({
        type: "fatigue",
        message: "Capacidad intermitente baja. Riesgo alto de pérdida de precisión y re-coordinación en los sets finales (3°, 4° o 5°) de juego de alta competencia.",
      });
    }

    // 2. Aspects to improve based on classification
    const aspectsToImprove: { title: string; desc: string }[] = [];
    if (sjVal !== null && sjVal < 20) {
      aspectsToImprove.push({
        title: "Fuerza Estática / Explosiva",
        desc: "Bajo reclutamiento de unidades motoras rápidas que limita el alcance vertical de bloqueo nulo.",
      });
    }
    if (cmjVal !== null && cmjVal < 22) {
      aspectsToImprove.push({
        title: "Rigidez Tendinosa / Reactividad",
        desc: "Fase de transición lenta en el ciclo estiramiento-acortamiento, reduciendo la elasticidad del salto.",
      });
    }
    if (ttestVal !== null && ttestVal > 10.0) {
      aspectsToImprove.push({
        title: "Frenado Excéntrico & Agilidad",
        desc: "Tiempo de desaceleración y reajuste en defensa lenta, riesgo de lesión en rodillas por rigidez lateral.",
      });
    }
    if (aspectsToImprove.length === 0) {
      aspectsToImprove.push({
        title: "Optimización de Potencia",
        desc: "Consolidación de la pliometría de media intensidad para refinar el alcance vertical.",
      });
    }

    // 3. Action plan recommendations (maximum 3)
    const recommendations: { title: string; desc: string }[] = [];
    if (phvVal !== null && phvVal < -0.5) {
      recommendations.push({
        title: "Pliometría Coordinativa y Estabilidad Articular",
        desc: "En fase Pre-PHV, priorizar saltos bipodales, aterrizajes estables y saltos con soga para consolidar la estructura ósea antes del pico de crecimiento acelerado.",
      });
    } else if (phvVal !== null && phvVal <= 0.5) {
      recommendations.push({
        title: "Control de Carga & Fuerza Multiposicional",
        desc: "Cercano al PHV máximo: evitar sobrecargas de alto impacto axial; enfatizar autocargas, técnica perfecta de sentadilla y fortalecimiento de core para amortiguar el estiramiento esquelético vertiginoso.",
      });
    } else {
      recommendations.push({
        title: "Fuerza General & Transferencia de Potencia",
        desc: "Dado el estatus Post-PHV consolidado, es ideal la introducción a sobrecarga guiada y pliometría intensa (coronas, saltos con obstáculo en altura) para potenciar la masa muscular ganada.",
      });
    }

    if (ttestVal !== null && ttestVal > 9.0) {
      recommendations.push({
        title: "Ejercicios de Desaceleración y Freno Agudo",
        desc: "Incorporar rutina específica de cambios de dirección lateral con frenos reactivos a un pie de apoyo (Single Leg Landing) para resguardo rotacional de LCA.",
      });
    }

    if (yoyoVal !== null && yoyoVal <= 720) {
      recommendations.push({
        title: "Entrenamiento Intermitente Específico",
        desc: "Establecer bloques fraccionados de juego (15s trabajo explosivo, 15s pausa activa leve) para elevar la tasa de recuperación de fosfocreatina muscular inter-sets.",
      });
    }

    if (recommendations.length < 3) {
      recommendations.push({
        title: "Fuerza de Núcleo Core & Estabilidad Lumbo-Pélvica",
        desc: "Fortalecimiento abdominal global para resguardar la columna en hiperextensiones de remate en red.",
      });
    }

    // backwards compatibility flat keys:
    return {
      anthropometric,
      physicalCapacities,
      volleyballProjection,
      phv: {
        label: phvLabel,
        level: phvLevel,
        desc: phvDesc,
        val: phvVal,
      },
      sprint: {
        label: sprintLabel,
        level: sprintLevel,
        desc: sprintDesc,
        val: sprintVal,
      },
      ttest: {
        label: ttestLabel,
        level: ttestLevel,
        desc: ttestDesc,
        val: ttestVal,
      },
      env: {
        label: envLabel,
        level: envLevel,
        desc: envDesc,
        val: envVal,
        ratio: envRatio,
      },
      sj: { label: sjLabel, level: sjLevel, desc: sjDesc, val: sjVal },
      yoyo: {
        label: yoyoLabel,
        level: yoyoLevel,
        desc: yoyoDesc,
        val: yoyoVal,
      },
      ieb: {
        label: iebLabel,
        level: iebLevel,
        desc: iebDesc,
        val: abalakovVal,
        ratio: iebRatio,
      },
      horiz: {
        label: horizLabel,
        level: horizLevel,
        desc: horizDesc,
        val: horizVal,
      },

      perfilDominanteLabel,
      estatusMadurativoLabel,
      estatusMadurativoDesc,
      alerts,
      aspectsToImprove,
      recommendations,
    };
  };

  const downloadPDF = (
    athlete: Athlete,
    testResults: any[],
    dateString: string,
    allAthleteRes: any[] = [],
  ) => {
    const doc = new jsPDF();
    const report = generateStructuredReport(
      athlete,
      testResults,
      allAthleteRes.length > 0 ? allAthleteRes : testResults,
    );

    // --- PAGE 1: IDENTIFICATION & CAPACITIES CLASSIFICATION ---
    doc.rect(5, 5, 200, 287, "S"); // Page 1 Border

    // Header Box (Slate Brand)
    doc.setFillColor(11, 19, 41);
    doc.rect(5, 5, 200, 32, "F");

    doc.setTextColor(250, 204, 21); // Yellow Gold
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.text("EVACLUB - RENDIMIENTO SQUAD", 12, 17);

    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
      "REPORTE DIAGNÓSTICO CIENTÍFICO INTEGRAL Y PLANIFICACIÓN INDIVIDUALIZADA",
      12,
      24,
    );
    doc.setFont("Helvetica", "bold");
    doc.text(`FECHA DE EVALUACIÓN: ${dateString}`, 12, 31);

    // Profile Information
    doc.setFillColor(241, 245, 249);
    doc.rect(10, 42, 190, 25, "F");

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.setFont("Helvetica", "bold");
    doc.text("PERFIL DE LA JUGADORA", 14, 48);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      `Nombre: ${athlete.name}  |  Sexo: ${athlete.sex === "M" ? "MASCULINO" : "FEMENINO"}  |  Edad: ${calculateAge(athlete.birthDate)} años`,
      14,
      54,
    );
    doc.text(
      `Categoría: ${athlete.category}  |  Posición: ${athlete.position}`,
      14,
      59,
    );
    doc.text(
      `Historial Lesiones: ${athlete.injuryHistory || "Ninguno"}  |  Obs: ${athlete.observations || "Sin observaciones"}`,
      14,
      64,
    );

    // Section 1 Header
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont("Helvetica", "bold");
    doc.text(
      "📊 1. CLASIFICACIÓN DEL PERFIL FÍSICO Y CAPACIDAD POR CAPACIDAD",
      10,
      75,
    );

    // Table header
    doc.setFillColor(15, 23, 42);
    doc.rect(10, 79, 190, 7, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text("CAPACIDAD / PRUEBA", 14, 84);
    doc.text("VALOR", 95, 84);
    doc.text("CLASIFICACIÓN CUALITATIVA", 130, 84);

    // Capacities rows definition
    const rows = [
      {
        name: "1. Madurez Biológica (PHV)",
        val:
          report.phv.val !== null
            ? report.phv.val.toFixed(2) + " años"
            : "No registrado",
        label: report.phv.label,
        desc: report.phv.desc,
        level: report.phv.level,
      },
      {
        name: "2. Sprint 10 metros (Aceleración)",
        val:
          report.sprint.val !== null
            ? report.sprint.val + " s"
            : "No registrado",
        label: report.sprint.label,
        desc: report.sprint.desc,
        level: report.sprint.level,
      },
      {
        name: "3. T-Test Modificado (Agilidad)",
        val:
          report.ttest.val !== null ? report.ttest.val + " s" : "No registrado",
        label: report.ttest.label,
        desc: report.ttest.desc,
        level: report.ttest.level,
      },
      {
        name: "4. Índice de Envergadura (Estructura)",
        val:
          report.env.val !== null
            ? "Ratio " + report.env.ratio
            : "No registrado",
        label: report.env.label,
        desc: report.env.desc,
        level: report.env.level,
      },
      {
        name: "5. Squat Jump (Fuerza Concéntrica)",
        val: report.sj.val !== null ? report.sj.val + " cm" : "No registrado",
        label: report.sj.label,
        desc: report.sj.desc,
        level: report.sj.level,
      },
      {
        name: "6. Yo-Yo IR1 (Resistencia Intermitente)",
        val:
          report.yoyo.val !== null ? report.yoyo.val + " m" : "No registrado",
        label: report.yoyo.label,
        desc: report.yoyo.desc,
        level: report.yoyo.level,
      },
      {
        name: "7. Índice de Brazos (Eficiencia)",
        val: report.ieb.val !== null ? report.ieb.ratio : "No registrado",
        label: report.ieb.label,
        desc: report.ieb.desc,
        level: report.ieb.level,
      },
      {
        name: "8. Salto Horizontal (Potencia Horiz.)",
        val:
          report.horiz.val !== null
            ? (report.horiz.val < 10
                ? report.horiz.val
                : report.horiz.val / 100
              ).toFixed(2) + " m"
            : "No registrado",
        label: report.horiz.label,
        desc: report.horiz.desc,
        level: report.horiz.level,
      },
    ];

    let ry = 90;
    rows.forEach((row) => {
      // Left & value col bold
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(row.name, 14, ry);
      doc.text(row.val, 95, ry);

      // Color code and label
      if (row.level === "success")
        doc.setTextColor(21, 128, 61); // Green
      else if (row.level === "warning")
        doc.setTextColor(194, 65, 12); // Orange
      else if (row.level === "danger")
        doc.setTextColor(185, 28, 28); // Red
      else doc.setTextColor(29, 78, 216); // Blue
      doc.text(row.label, 130, ry);

      // Subtext description
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      const splitDesc = doc.splitTextToSize(row.desc, 180);
      doc.text(splitDesc, 14, ry + 4.5);

      // Adjust ry position
      const textHeight = splitDesc.length * 3.5;
      ry += 4.5 + textHeight + 2.5;

      // Zebra line separator
      doc.setDrawColor(241, 245, 249);
      doc.line(10, ry - 1, 200, ry - 1);
      ry += 1.5;
    });

    // Dominant Profile Box
    ry += 1.5;
    doc.setFillColor(248, 250, 252);
    doc.rect(10, ry, 190, 11, "F");

    doc.setTextColor(15, 23, 42);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Perfil General Dominante:", 14, ry + 7);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(29, 78, 216);
    doc.text(report.perfilDominanteLabel, 58, ry + 7);

    // Maduration biological Box
    ry += 14;
    doc.setFillColor(248, 250, 252);
    doc.rect(10, ry, 190, 20, "F");

    doc.setTextColor(15, 23, 42);
    doc.setFont("Helvetica", "bold");
    doc.text("Estatus Madurativo (PHV):", 14, ry + 6);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(194, 65, 12);
    doc.text(report.estatusMadurativoLabel, 58, ry + 6);

    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const splitMader = doc.splitTextToSize(report.estatusMadurativoDesc, 180);
    doc.text(splitMader, 14, ry + 12);

    // --- PAGE 2: ALERTS, IMPROVEMENTS & TRAINING RECOMMENDATIONS ---
    doc.addPage();
    doc.rect(5, 5, 200, 287, "S"); // Page 2 Border

    // Elegant header bar for Page 2
    doc.setFillColor(15, 23, 42);
    doc.rect(5, 5, 200, 14, "F");
    doc.setTextColor(250, 204, 21);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.text("ALERTAS DERIVADAS, CLINICA Y PLAN DE ACCIÓN FÍSICA", 12, 14);

    let py = 28;

    // Section 2: Factores de Desarrollo Prioritarios
    doc.setTextColor(185, 28, 28);
    doc.setFontSize(11);
    doc.text("2. FACTORES DE DESARROLLO PRIORITARIOS", 10, py);
    py += 6;

    report.alerts.forEach((alert) => {
      const isDanger = alert.type === "fatigue" || alert.type === "lesion_risk";
      if (isDanger) {
        doc.setFillColor(254, 242, 242);
        doc.setDrawColor(254, 226, 226);
      } else {
        doc.setFillColor(240, 253, 244);
        doc.setDrawColor(220, 252, 231);
      }
      doc.rect(10, py, 190, 24, "FD");

      doc.setTextColor(
        isDanger ? 185 : 21,
        isDanger ? 28 : 128,
        isDanger ? 28 : 61,
      );
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text(
        alert.type.includes("fatigue")
          ? "FATIGA CARDIOVASCULAR (Yo-Yo)"
          : "RIESGO MECÁNICO DE FRENADO (Horizontal vs Agilidad)",
        14,
        py + 6,
      );

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(7.5);
      const splitMsg = doc.splitTextToSize(alert.message, 182);
      doc.text(splitMsg, 14, py + 12);

      py += 27;
    });

    // Section 3: Aspectos Clínico-Deportivos a Mejorar
    py += 2;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont("Helvetica", "bold");
    doc.text("🎯 3. ASPECTOS CLÍNICO-DEPORTIVOS A MEJORAR", 10, py);
    py += 6;

    doc.setFillColor(248, 250, 252);
    doc.rect(10, py, 190, 30, "F");

    let ay = py + 6;
    report.aspectsToImprove.slice(0, 3).forEach((asp) => {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`• ${asp.title}`, 14, ay);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(asp.desc, 18, ay + 4);

      ay += 8.5;
    });
    py += 33;

    // Section 4: Plan de Acción y Sugerencias de Entrenamiento
    py += 3;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont("Helvetica", "bold");
    doc.text("🛠️ 4. PLAN DE ACCIÓN Y SUGERENCIAS DE ENTRENAMIENTO", 10, py);
    py += 7;

    report.recommendations.forEach((rec, idx) => {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(29, 78, 216); // Royal Blue link
      doc.text(`Recomendación ${idx + 1}: ${rec.title}`, 12, py);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      const splitRec = doc.splitTextToSize(rec.desc, 184);
      doc.text(splitRec, 14, py + 4.5);

      const recHeight = splitRec.length * 3.5;
      py += 4.5 + recHeight + 3.5;
    });

    // Save compiled PDF Report
    doc.save(
      `Informe_EvaClub_Baremos_${athlete.name.replace(/\s+/g, "_")}_${dateString.replace(/\//g, "-")}.pdf`,
    );
  };

  interface EvaluationFlowProps {
    athlete: Athlete;
    results: TestResult[];
    onComplete: () => void;
    onAddResult: (res: Omit<TestResult, "id">) => Promise<void> | void;
  }

  const EvaluationFlow = ({
    athlete,
    results,
    onComplete,
    onAddResult,
  }: EvaluationFlowProps) => {
    const [step, setStep] = useState<"test" | "input" | "summary">("test");
    const [selectedTest, setSelectedTest] = useState<TestDefinition | null>(
      null,
    );
    const [inputValue, setInputValue] = useState<string>("");
    const [sessionResults, setSessionResults] = useState<
      Omit<TestResult, "id">[]
    >([]);
    const [evaluationDate, setEvaluationDate] = useState<string>(
      format(new Date(), "yyyy-MM-dd"),
    );
    const [isSaving, setIsSaving] = useState(false);

    const handleAddTempResult = (res: Omit<TestResult, "id">) => {
      setSessionResults((prev) => {
        const idx = prev.findIndex((r) => r.testId === res.testId);
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = res;
          return next;
        }
        return [...prev, res];
      });
    };

    const handleSave = () => {
      if (!selectedTest) return;
      const val = Number(inputValue);
      const rule = selectedTest.interpretationRules.find(
        (r) => val >= r.min && val < r.max,
      );

      const result: Omit<TestResult, "id"> = {
        athleteId: athlete.id,
        testId: selectedTest.id,
        date: new Date(evaluationDate + "T12:00:00").toISOString(),
        value: val,
        interpretation: rule?.feedback || "Evaluación registrada",
        level: rule?.level || "info",
      };

      handleAddTempResult(result);
      setInputValue("");
      setSelectedTest(null);
      setStep("test");
    };

    const handleFinalSave = async () => {
      setIsSaving(true);
      try {
        for (const res of sessionResults) {
          const finalResult = {
            ...res,
            date: new Date(evaluationDate + "T12:00:00").toISOString(),
          };
          await onAddResult(finalResult);
        }
        onComplete();
      } catch (err) {
        console.error(err);
        alert(
          "Hubo un error al registrar las evaluaciones en la base de datos.",
        );
      } finally {
        setIsSaving(false);
      }
    };

    return (
      <div className="animate-in slide-in-from-bottom-10 duration-500 pb-24">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex items-center gap-6">
            <button
              onClick={() => {
                if (step === "test") onComplete();
                else if (step === "summary") setStep("test");
                else setStep("test");
              }}
              className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 transition-all text-brand-yellow"
            >
              <ChevronRight className="rotate-180" size={24} />
            </button>
            <div>
              <h1 className="text-4xl font-black text-white uppercase tracking-tighter">
                {step === "summary" ? "RESUMEN E INFORME" : "REGISTRO DE TEST"}
              </h1>
              <p className="text-brand-yellow text-xs font-black tracking-[0.3em] uppercase mt-1">
                Jugadora: {athlete.name}
              </p>
            </div>
          </div>

          {step === "test" && (
            <button
              onClick={() => setStep("summary")}
              disabled={sessionResults.length === 0}
              className="btn-secondary px-8 py-4 text-sm font-black tracking-widest flex items-center gap-3 shadow-xl shadow-yellow-500/10 disabled:opacity-40"
            >
              <ClipboardCheck size={20} />
              VER INFORME Y GUARDAR ({sessionResults.length})
            </button>
          )}
        </header>

        {step === "test" && (
          <div className="space-y-12 pb-20">
            <div className="p-6 bg-slate-900/30 rounded-3xl border border-white/5 max-w-xl flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
                  Fecha de la sesión de evaluación
                </p>
                <p className="text-xs text-slate-400">
                  Modifica la fecha para guardar registros con un día
                  específico:
                </p>
              </div>
              <input
                type="date"
                value={evaluationDate}
                onChange={(e) => setEvaluationDate(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-white font-bold p-3 rounded-2xl focus:outline-none focus:border-brand-yellow font-mono text-xs w-full sm:w-auto"
              />
            </div>

            {[
              "Antropometría",
              "Madurez Biológica",
              "Potencia",
              "Velocidad",
              "Agilidad",
              "Resistencia",
            ].map((cat) => (
              <div key={cat} className="space-y-6">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.4em] border-l-4 border-brand-yellow pl-3">
                  {cat}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {TEST_DEFINITIONS.filter((t) => t.category === cat).map(
                    (test) => {
                      const existingResult = sessionResults.find(
                        (r) => r.testId === test.id,
                      );
                      return (
                        <Card
                          key={test.id}
                          className={cn(
                            "p-6 flex flex-col gap-4 hover:bg-slate-900 transition-all border-t-4 cursor-pointer relative overflow-hidden",
                            existingResult
                              ? "border-t-green-500 bg-green-500/5 shadow-lg shadow-green-500/5"
                              : "border-t-slate-800",
                          )}
                          onClick={() => {
                            setSelectedTest(test);
                            if (test.id === "phv") {
                              setStep("input");
                            } else {
                              setInputValue(
                                existingResult
                                  ? String(existingResult.value)
                                  : "",
                              );
                              setStep("input");
                            }
                          }}
                        >
                          {existingResult && (
                            <div className="absolute top-2 right-2">
                              <Badge variant="success">Registrado</Badge>
                            </div>
                          )}

                          <div className="flex justify-between items-start">
                            <p className="font-black text-white text-lg leading-tight uppercase tracking-tight">
                              {test.name}
                            </p>
                            <Activity
                              size={18}
                              className={
                                existingResult
                                  ? "text-green-500"
                                  : "text-brand-blue opacity-50"
                              }
                            />
                          </div>

                          {existingResult ? (
                            <div className="mt-2 text-center p-3 bg-slate-950/50 rounded-xl border border-white/5">
                              <p className="text-3xl font-black text-brand-yellow font-mono">
                                {existingResult.value}
                              </p>
                              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                                {test.unit}
                              </p>
                              <button className="mt-3 text-[10px] font-black text-brand-blue uppercase tracking-widest hover:text-white transition-colors">
                                Cambiar valor
                              </button>
                            </div>
                          ) : (
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-relaxed">
                              {test.objective}
                            </p>
                          )}
                        </Card>
                      );
                    },
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === "input" && selectedTest && (
          <div className="max-w-4xl mx-auto space-y-8">
            {selectedTest.id === "phv" ? (
              <PHVEvaluation
                athlete={athlete}
                onSave={(val, secondary, interp) => {
                  const result: Omit<TestResult, "id"> = {
                    athleteId: athlete.id,
                    testId: "phv",
                    date: new Date(evaluationDate + "T12:00:00").toISOString(),
                    value: val,
                    secondaryValues: secondary,
                    interpretation: interp,
                    level: val > 1.0 ? "warning" : "success",
                  };
                  handleAddTempResult(result);
                  setSelectedTest(null);
                  setStep("test");
                }}
              />
            ) : (
              <div className="max-w-2xl mx-auto w-full">
                <Card className="p-8 border-t-8 border-brand-blue relative">
                  <header className="mb-10">
                    <Badge variant="info">{selectedTest.category}</Badge>
                    <h2 className="text-5xl font-black text-white mt-4 uppercase tracking-tighter">
                      {selectedTest.name}
                    </h2>
                    <p className="text-slate-400 text-lg mt-2 font-medium">
                      {selectedTest.objective}
                    </p>
                  </header>

                  <div className="flex flex-col items-center gap-10">
                    <div className="text-center group w-full">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4 block">
                        Captura {selectedTest.unit}
                      </label>
                      <input
                        autoFocus
                        type="number"
                        step="0.01"
                        placeholder="00.0"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        className="text-8xl font-black text-center w-full bg-transparent text-white border-b-8 border-brand-blue focus:outline-none focus:border-brand-yellow transition-colors font-mono py-6"
                      />
                    </div>

                    <div className="flex w-full gap-4">
                      <button
                        onClick={() => setStep("test")}
                        className="px-8 py-4 text-slate-400 font-bold border border-slate-700 rounded-2xl hover:bg-white/5 transition-colors uppercase tracking-[0.2em] text-sm"
                      >
                        Cancelar
                      </button>
                      <button
                        disabled={!inputValue}
                        onClick={handleSave}
                        className="btn-secondary flex-1 py-6 text-xl tracking-[0.2em] shadow-2xl shadow-yellow-500/20"
                      >
                        PROCESAR
                      </button>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}

        {step === "summary" && (
          <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-300">
            <Card className="p-8 border-t-8 border-brand-yellow space-y-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-white/5">
                <div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight">
                    BORRADOR DE EVALUACIÓN
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Valores registrados listos para persistir con la fecha
                    asignada:
                  </p>
                </div>
                <div className="flex flex-col sm:items-end">
                  <span className="text-[10.5px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                    Fecha del Registro
                  </span>
                  <input
                    type="date"
                    value={evaluationDate}
                    onChange={(e) => setEvaluationDate(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-white font-bold p-2.5 rounded-xl focus:outline-none focus:border-brand-yellow font-mono text-xs"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/5">
                <table className="w-full text-left">
                  <thead className="bg-slate-950 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    <tr>
                      <th className="px-6 py-4">Prueba</th>
                      <th className="px-6 py-4 text-center">Registrado</th>
                      <th className="px-6 py-4 text-right">
                        Diagnóstico del Test
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {sessionResults.map((r) => {
                      const test = TEST_DEFINITIONS.find(
                        (t) => t.id === r.testId,
                      );
                      return (
                        <tr key={r.testId} className="hover:bg-white/[0.01]">
                          <td className="px-6 py-4 font-bold text-white text-sm">
                            {test?.name}
                          </td>
                          <td className="px-6 py-4 text-center font-mono font-black text-brand-yellow text-base">
                            {r.value}{" "}
                            <span className="text-[10px] opacity-40 uppercase font-sans ml-1">
                              {test?.unit}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span
                              className={cn(
                                "inline-block px-2.5 py-1 text-[9px] font-black border uppercase rounded-full mb-1",
                                r.testId === "phv" ? (
                                  r.value < -1.0 ? "text-blue-400 bg-blue-500/10 border-blue-500/20" :
                                  r.value <= 1.0 ? "text-brand-yellow bg-yellow-500/10 border-yellow-500/20" :
                                  "text-green-400 bg-green-500/10 border-green-500/20"
                                ) : (
                                  r.level === "success"
                                    ? "text-green-400 bg-green-500/10 border-green-500/20"
                                    : r.level === "warning"
                                      ? "text-brand-yellow bg-yellow-500/10 border-yellow-500/20"
                                      : "text-red-400 bg-red-400/10 border-red-400/20"
                                ),
                              )}
                            >
                              {r.testId === "phv" ? (
                                r.value < -1.0 ? "Pre-puberal" : r.value <= 1.0 ? "Circum-puberal" : "Post-puberal"
                              ) : (
                                r.level === "success"
                                  ? "Élite"
                                  : r.level === "warning"
                                    ? "Promedio"
                                    : "Bajo"
                              )}
                            </span>
                            <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed font-medium italic max-w-sm ml-auto">
                              "{r.interpretation}"
                            </p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-white/5">
                <button
                  onClick={() => setStep("test")}
                  className="px-6 py-4 text-slate-400 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-colors uppercase tracking-[0.1em] text-xs font-black"
                >
                  Volver a editar pruebas
                </button>

                <button
                  onClick={() => {
                    const displayDate = format(
                      new Date(evaluationDate + "T12:00:00"),
                      "dd/MM/yyyy",
                    );
                    downloadPDF(athlete, sessionResults, displayDate);
                  }}
                  className="px-6 py-4 text-white bg-slate-900 border border-slate-800 rounded-2xl hover:bg-slate-850 hover:text-brand-yellow transition-all uppercase tracking-[0.1em] text-xs font-black flex items-center justify-center gap-2"
                >
                  Descargar Informe PDF
                </button>

                <button
                  disabled={isSaving}
                  onClick={handleFinalSave}
                  className="btn-secondary flex-1 py-4 text-sm font-black tracking-[0.15em] shadow-xl shadow-yellow-500/10 flex items-center justify-center gap-2"
                >
                  {isSaving
                    ? "REGISTRANDO EVALUACIÓN..."
                    : "GUARDAR Y FINALIZAR"}
                </button>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  };

  interface AthleteReportsProps {
    selectedAthleteId: string | null;
    athletes: Athlete[];
    results: TestResult[];
    isEvaluating: boolean;
    onStartEvaluation: () => void;
    onStopEvaluation: () => void;
    onAddResult: (res: Omit<TestResult, "id">) => Promise<void> | void;
    onBack: () => void;
    onNavigateHome: () => void;
  }

  const AthleteReports = ({
    selectedAthleteId,
    athletes,
    results,
    isEvaluating,
    onStartEvaluation,
    onStopEvaluation,
    onAddResult,
    onBack,
    onNavigateHome,
  }: AthleteReportsProps) => {
    if (!selectedAthleteId) {
      return (
        <div className="text-center py-20 animate-in fade-in zoom-in duration-500">
          <Layers size={64} className="mx-auto text-slate-800 mb-4" />
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-700 uppercase tracking-tighter">
            SELECCIONA UNA JUGADORA
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Para visualizar el análisis 360° del rendimiento
          </p>
          <button
            onClick={onNavigateHome}
            className="mt-6 btn-primary py-2 px-4 text-xs"
          >
            VER CATEGORÍAS
          </button>
        </div>
      );
    }

    const athlete = athletes.find((a) => a.id === selectedAthleteId);

    if (isEvaluating && athlete) {
      return (
        <EvaluationFlow
          athlete={athlete}
          results={results}
          onComplete={onStopEvaluation}
          onAddResult={onAddResult}
        />
      );
    }

    // Filter results of athlete
    const athleteRes = results.filter((r) => r.athleteId === selectedAthleteId);

    // Extract unique evaluation session dates (grouped by format YYYY-MM-DD)
    const uniqueDates = useMemo(() => {
      const dates = athleteRes.map((r) => r.date.substring(0, 10)); // YYYY-MM-DD
      return Array.from(new Set(dates)).sort((a, b) => b.localeCompare(a)); // Newest first
    }, [athleteRes]);

    const [selectedDate, setSelectedDate] = useState<string>("");
    const [compareDate, setCompareDate] = useState<string>("none");
    const [activeReportTab, setActiveReportTab] = useState<
      "diagnostic" | "evolution"
    >("diagnostic");

    // Automatically select target date
    useEffect(() => {
      if (uniqueDates.length > 0) {
        if (!selectedDate || !uniqueDates.includes(selectedDate)) {
          setSelectedDate(uniqueDates[0]);
        }
      } else {
        setSelectedDate("");
      }
    }, [uniqueDates, selectedDate]);

    // If comparing, make sure compareDate is still valid
    useEffect(() => {
      if (compareDate !== "none" && !uniqueDates.includes(compareDate)) {
        setCompareDate("none");
      }
      if (compareDate === selectedDate && uniqueDates.length > 1) {
        const remaining = uniqueDates.filter((d) => d !== selectedDate);
        setCompareDate(remaining[0]);
      } else if (uniqueDates.length <= 1) {
        setCompareDate("none");
      }
    }, [selectedDate, compareDate, uniqueDates]);

    // Filter session records
    const currentSessionResults = useMemo(() => {
      if (!selectedDate) return [];
      return athleteRes.filter((r) => r.date.substring(0, 10) === selectedDate);
    }, [selectedDate, athleteRes]);

    const compareSessionResults = useMemo(() => {
      if (compareDate === "none") return [];
      return athleteRes.filter((r) => r.date.substring(0, 10) === compareDate);
    }, [compareDate, athleteRes]);

    // Calculate scores for Radar Chart using exact mapped indices, avoiding placeholders!
    const categoryAverages = useMemo(() => {
      return ["Potencia", "Velocidad", "Agilidad", "Resistencia"].map((cat) => {
        const testsInCat = TEST_DEFINITIONS.filter((t) => t.category === cat);

        // Target results for selectedDate
        const activeTests = currentSessionResults.filter((r) =>
          testsInCat.some((t) => t.id === r.testId),
        );
        let currentSum = 0;
        activeTests.forEach((r) => {
          currentSum += getTestScore(r.testId, r.value);
        });
        const currentAvg =
          activeTests.length > 0
            ? Math.round(currentSum / activeTests.length)
            : 30;

        // Comparison results
        let hasCompareValue = false;
        let compareAvg = 30;
        if (compareDate !== "none") {
          const compTests = compareSessionResults.filter((r) =>
            testsInCat.some((t) => t.id === r.testId),
          );
          if (compTests.length > 0) {
            let compSum = 0;
            compTests.forEach((r) => {
              compSum += getTestScore(r.testId, r.value);
            });
            compareAvg = Math.round(compSum / compTests.length);
            hasCompareValue = true;
          }
        }

        return {
          subject: cat,
          Actual: currentAvg,
          Comparación: hasCompareValue ? compareAvg : undefined,
          fullMark: 100,
        };
      });
    }, [
      selectedDate,
      compareDate,
      currentSessionResults,
      compareSessionResults,
    ]);

    // Filter detailed history list
    const historyList = useMemo(() => {
      return [...athleteRes].sort((a, b) => b.date.localeCompare(a.date));
    }, [athleteRes]);

    return (
      <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-700">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 md:gap-6 bg-slate-900/40 p-4 md:p-8 rounded-2xl md:rounded-3xl border border-white/5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-6 w-full md:w-auto">
            <div className="w-14 h-14 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-2xl lg:rounded-3xl bg-brand-yellow font-black text-slate-950 text-2xl sm:text-3xl lg:text-4xl shadow-2xl flex items-center justify-center border-4 lg:border-8 border-slate-900 flex-shrink-0">
              {athlete?.name[0]}
            </div>
            <div className="min-w-0">
              <p className="text-brand-yellow text-[9px] md:text-xs font-black tracking-[0.2em] md:tracking-[0.4em] mb-1 uppercase">
                REPORTE DE RENDIMIENTO
              </p>
              <h1 className="text-xl sm:text-3xl lg:text-4xl lg:text-5xl font-black text-white tracking-tight leading-none uppercase truncate">
                {athlete?.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-3">
                <Badge variant="info">{athlete?.category}</Badge>
                <div className="hidden sm:block h-4 w-[2px] bg-slate-700" />
                <span className="text-brand-blue font-black text-[10px] md:text-xs tracking-widest uppercase">
                  {athlete?.position}
                </span>
                <div className="h-4 w-[2px] bg-slate-700" />
                <div className="flex items-center gap-3">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-slate-500 uppercase">
                      Edad
                    </span>
                    <span className="text-xs font-bold text-white font-mono">
                      {athlete ? calculateAge(athlete.birthDate) : "--"} años
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-slate-500 uppercase">
                      Sexo
                    </span>
                    <span className="text-xs font-bold text-white">
                      {athlete?.sex === "M" ? "MASCULINO" : "FEMENINO"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={onStartEvaluation}
              className="btn-secondary flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-black"
            >
              <Plus size={16} />
              NUEVO REGISTRO
            </button>
            <button
              onClick={onBack}
              className="btn-primary flex-1 sm:flex-none bg-white/5 text-slate-400 border border-white/5 hover:text-white uppercase text-[9px] tracking-widest font-black py-2 px-4 text-center"
            >
              VOLVER AL SQUAD
            </button>
          </div>
        </header>

        {uniqueDates.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/30 border-2 border-dashed border-slate-800 rounded-3xl">
            <ClipboardCheck
              className="mx-auto text-slate-600 mb-4 animate-bounce"
              size={48}
            />
            <h3 className="text-xl font-black text-white uppercase tracking-wider">
              Sin evaluaciones registradas
            </h3>
            <p className="text-xs text-slate-400 mt-2">
              Aún no hay tests de rendimiento muscular para esta jugadora.
              Registre su primera prueba.
            </p>
            <button
              onClick={onStartEvaluation}
              className="mt-6 btn-secondary px-6 py-3 text-xs"
            >
              COMENZAR REGISTRO
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Diagnostic date control panel */}
            <div className="bg-slate-950 p-4 rounded-3xl border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-3">
                  <Calendar className="text-brand-yellow" size={18} />
                  <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Ver Evaluación del:
                  </span>
                  <select
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-slate-900 border border-slate-800 text-white font-bold text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-yellow font-mono"
                  >
                    {uniqueDates.map((d) => (
                      <option key={d} value={d}>
                        {format(
                          new Date(d + "T12:00:00"),
                          "dd 'de' MMMM, yyyy",
                          { locale: es },
                        )}
                      </option>
                    ))}
                  </select>
                </div>

                {uniqueDates.length > 1 && (
                  <div className="flex items-center gap-3 border-t md:border-t-0 pt-3 md:pt-0 border-white/5">
                    <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Comparar con:
                    </span>
                    <select
                      value={compareDate}
                      onChange={(e) => setCompareDate(e.target.value)}
                      className="bg-slate-900 border border-slate-800 text-white font-bold text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-yellow font-mono"
                    >
                      <option value="none">-- NINGUNA --</option>
                      {uniqueDates
                        .filter((d) => d !== selectedDate)
                        .map((d) => (
                          <option key={d} value={d}>
                            {format(new Date(d + "T12:00:00"), "dd/MM/yyyy")}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  const displayDate = selectedDate
                    ? format(new Date(selectedDate + "T12:00:00"), "dd/MM/yyyy")
                    : "--";
                  downloadPDF(
                    athlete,
                    currentSessionResults,
                    displayDate,
                    athleteRes,
                  );
                }}
                className="w-full md:w-auto px-5 py-2.5 bg-brand-blue hover:bg-brand-blue/80 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2"
              >
                Descargar Informe PDF
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
              <Card className="p-4 sm:p-6 lg:p-8 lg:col-span-4 bg-slate-950 flex flex-col items-center justify-between">
                <div className="w-full">
                  <h2 className="text-[10px] sm:text-xs font-black text-slate-500 mb-6 border-l-4 border-brand-yellow pl-3 uppercase tracking-[0.3em] w-full">
                    Gráfico de Capacidades
                  </h2>
                  <p className="text-[10px] text-slate-400 mb-4">
                    Niveles calculados en base a resultados{" "}
                    {compareDate !== "none" && "(Comparación activa)"}.
                  </p>
                </div>

                <div className="h-64 sm:h-72 w-full mb-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart
                      cx="50%"
                      cy="50%"
                      outerRadius="75%"
                      data={categoryAverages}
                    >
                      <PolarGrid stroke="#1e293b" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 10,
                          fontWeight: "bold",
                        }}
                      />
                      <Radar
                        name="Actual"
                        dataKey="Actual"
                        stroke="#eab308"
                        fill="#eab308"
                        fillOpacity={0.35}
                      />
                      {compareDate !== "none" && (
                        <Radar
                          name="Comparativa"
                          dataKey="Comparación"
                          stroke="#2563eb"
                          fill="#2563eb"
                          fillOpacity={0.25}
                        />
                      )}
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                <div className="w-full">
                  <div className="p-4 bg-white/[0.02] rounded-2xl border border-white/5">
                    <h3 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3">
                      Resumen de Sesión
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="text-center p-3 bg-slate-900 rounded-xl border border-white/5">
                        <p className="text-brand-blue font-black text-lg font-mono">
                          {currentSessionResults.length}
                        </p>
                        <p className="text-[8px] font-black text-slate-500 uppercase">
                          Pruebas en Sesión
                        </p>
                      </div>
                      <div className="text-center p-3 bg-slate-900 rounded-xl border border-white/5">
                        <p className="text-brand-yellow font-black text-sm uppercase">
                          {currentSessionResults.filter(
                            (r) => r.level === "success",
                          ).length > 1
                            ? "Forte"
                            : "Formativo"}
                        </p>
                        <p className="text-[8px] font-black text-slate-500 uppercase">
                          Perfil Gral
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <div className="lg:col-span-8 space-y-6 md:space-y-8">
                {/* Tabs Selector */}
                <div className="flex border-b border-white/5 gap-6 mb-6">
                  <button
                    onClick={() => setActiveReportTab("diagnostic")}
                    className={cn(
                      "pb-4 text-xs font-black uppercase tracking-widest transition-all",
                      activeReportTab === "diagnostic"
                        ? "text-brand-yellow border-b-2 border-brand-yellow font-black"
                        : "text-slate-500 hover:text-slate-350",
                    )}
                  >
                    📋 Diagnóstico de Rendimiento
                  </button>
                  <button
                    onClick={() => setActiveReportTab("evolution")}
                    className={cn(
                      "pb-4 text-xs font-black uppercase tracking-widest transition-all",
                      activeReportTab === "evolution"
                        ? "text-brand-yellow border-b-2 border-brand-yellow font-black"
                        : "text-slate-500 hover:text-slate-350",
                    )}
                  >
                    📈 Evolución Temporal
                  </button>
                </div>

                <Card className="p-8">
                  {activeReportTab === "diagnostic" && athlete ? (
                    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
                      {/* SECTION 1: CLASIFICACIÓN DEL PERFIL FISICO Y CAPACIDADES */}
                      <div className="space-y-6">
                        <div className="flex items-center gap-4 mb-2">
                          <div className="p-3 bg-blue-500/10 text-brand-blue rounded-2xl border border-blue-500/15">
                            <Sparkles
                              size={24}
                              className="animate-pulse text-brand-blue"
                            />
                          </div>
                          <div>
                            <h2 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] mb-0.5">
                              📊 1. CLASIFICACIÓN POR CAPACIDAD & BAREMOS INTERNOS
                            </h2>
                            <p className="text-[10px] text-slate-400 font-medium">
                              Marcas registradas evaluadas contra la matriz calibrada del Club.
                            </p>
                          </div>
                        </div>

                        {(() => {
                          const rpt = generateStructuredReport(
                            athlete,
                            currentSessionResults,
                            athleteRes,
                          );
                          return (
                            <>
                              {/* Perfil & Estatus Banner */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-4 bg-slate-900 border border-white/10 rounded-2xl flex flex-col justify-between">
                                  <span className="text-[8px] font-black text-brand-blue uppercase tracking-widest">
                                    Perfil General Dominante
                                  </span>
                                  <p className="text-sm font-black text-white mt-1 uppercase tracking-tight leading-none pt-1">
                                    {rpt.perfilDominanteLabel}
                                  </p>
                                </div>
                                <div className="p-4 bg-slate-900 border border-white/10 rounded-2xl flex flex-col justify-between">
                                  <div>
                                    <span className="text-[8px] font-black text-brand-yellow uppercase tracking-widest">
                                      Estatus Madurativo (Biomaduración PHV)
                                    </span>
                                    <p className="text-sm font-black text-white mt-1 leading-none pt-1">
                                      {rpt.estatusMadurativoLabel}
                                    </p>
                                  </div>
                                  <p className="text-[10px] text-slate-400 mt-2 font-normal leading-relaxed border-t border-white/5 pt-2">
                                    {rpt.estatusMadurativoDesc}
                                  </p>
                                </div>
                              </div>

                              {/* 8 capacities detailed cards */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                {[
                                  {
                                    id: "phv",
                                    title: "1. Madurez Biológica (PHV)",
                                    val:
                                      rpt.phv.val !== null
                                        ? rpt.phv.val.toFixed(2) + " años"
                                        : "No registrado",
                                    label: rpt.phv.label,
                                    desc: rpt.phv.desc,
                                    level: rpt.phv.level,
                                  },
                                  {
                                    id: "sprint10",
                                    title: "2. Sprint 10 metros (Aceleración)",
                                    val:
                                      rpt.sprint.val !== null
                                        ? rpt.sprint.val + " s"
                                        : "No registrado",
                                    label: rpt.sprint.label,
                                    desc: rpt.sprint.desc,
                                    level: rpt.sprint.level,
                                  },
                                  {
                                    id: "ttest",
                                    title: "3. T-Test Modificado (Agilidad)",
                                    val:
                                      rpt.ttest.val !== null
                                        ? rpt.ttest.val + " s"
                                        : "No registrado",
                                    label: rpt.ttest.label,
                                    desc: rpt.ttest.desc,
                                    level: rpt.ttest.level,
                                  },
                                  {
                                    id: "envergadura",
                                    title: "4. Índ. de Envergadura (Estructura)",
                                    val:
                                      rpt.env.val !== null
                                        ? "Ratio: " + rpt.env.ratio
                                        : "No registrado",
                                    label: rpt.env.label,
                                    desc: rpt.env.desc,
                                    level: rpt.env.level,
                                  },
                                  {
                                    id: "sj",
                                    title: "5. Squat Jump (Fuerza Concéntrica)",
                                    val:
                                      rpt.sj.val !== null
                                        ? rpt.sj.val + " cm"
                                        : "No registrado",
                                    label: rpt.sj.label,
                                    desc: rpt.sj.desc,
                                    level: rpt.sj.level,
                                  },
                                  {
                                    id: "yoyo",
                                    title: "6. Yo-Yo IR1 Adaptado (Fondo)",
                                    val:
                                      rpt.yoyo.val !== null
                                        ? rpt.yoyo.val + " m"
                                        : "No registrado",
                                    label: rpt.yoyo.label,
                                    desc: rpt.yoyo.desc,
                                    level: rpt.yoyo.level,
                                  },
                                  {
                                    id: "ieb",
                                    title: "7. Índice de Brazos (Eficiencia)",
                                    val:
                                      rpt.ieb.val !== null
                                        ? rpt.ieb.ratio
                                        : "No registrado",
                                    label: rpt.ieb.label,
                                    desc: rpt.ieb.desc,
                                    level: rpt.ieb.level,
                                  },
                                  {
                                    id: "horizontal",
                                    title: "8. Salto Horizontal (Potencia)",
                                    val:
                                      rpt.horiz.val !== null
                                        ? (rpt.horiz.val < 10
                                            ? rpt.horiz.val
                                            : rpt.horiz.val / 100
                                          ).toFixed(2) + " m"
                                        : "No registrado",
                                    label: rpt.horiz.label,
                                    desc: rpt.horiz.desc,
                                    level: rpt.horiz.level,
                                  },
                                ].map((row) => (
                                  <div
                                    key={row.id}
                                    className="p-4 bg-slate-900/50 border border-white/5 hover:border-slate-800 transition-all rounded-2xl flex flex-col justify-between space-y-2"
                                  >
                                    <div className="flex justify-between items-start gap-2">
                                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        {row.title}
                                      </span>
                                      <span
                                        className={cn(
                                          "text-[8px] font-black border uppercase px-2 py-0.5 rounded-full flex-shrink-0",
                                          row.level === "success"
                                            ? "text-green-400 bg-green-500/10 border-green-500/20"
                                            : row.level === "warning"
                                              ? "text-orange-400 bg-orange-500/10 border-orange-500/20"
                                              : row.level === "danger"
                                                ? "text-red-400 bg-red-450/10 border-red-500/15"
                                                : "text-brand-blue bg-blue-500/10 border-blue-500/20",
                                        )}
                                      >
                                        {row.label}
                                      </span>
                                    </div>
                                    <div className="mt-1">
                                      <p className="text-2xl font-black text-brand-yellow font-mono">
                                        {row.val}
                                      </p>
                                      <p className="text-[10px] text-slate-400 leading-relaxed font-normal mt-1">
                                        {row.desc}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* SECTION 2: FACTORES DE DESARROLLO */}
                              <div className="p-6 md:p-8 space-y-6 border-l-4 border-l-red-500 bg-slate-950/50 rounded-2xl border border-white/5">
                                <div>
                                  <h2 className="text-[10px] sm:text-xs font-black text-red-500 uppercase tracking-[0.3em] mb-1">
                                    2. FACTORES DE DESARROLLO PRIORITARIOS
                                  </h2>
                                  <p className="text-xs text-slate-400 font-medium">
                                    Cruce matemático preventivo de perfiles musculares para detección oportuna de riesgos.
                                  </p>
                                </div>

                                <div className="space-y-4">
                                  {rpt.alerts.map((alert, index) => (
                                    <div
                                      key={index}
                                      className={cn(
                                        "p-4 rounded-xl border flex gap-3",
                                        alert.type === "fatigue" ||
                                          alert.type === "lesion_risk"
                                          ? "bg-red-950/15 border-red-900/40"
                                          : "bg-green-950/10 border-green-900/30",
                                      )}
                                    >
                                      <AlertTriangle
                                        className={cn(
                                          "w-5 h-5 flex-shrink-0 mt-0.5",
                                          alert.type === "fatigue" ||
                                            alert.type === "lesion_risk"
                                            ? "text-red-400"
                                            : "text-green-500",
                                        )}
                                      />
                                      <div>
                                        <p className="text-xs font-black text-white uppercase tracking-wider">
                                          {alert.type.includes("fatigue")
                                            ? "Fatiga Cardiovascular (Carga Yo-Yo)"
                                            : "Riesgo Mecánico de Frenado y Desaceleración"}
                                        </p>
                                        <p className="text-[11px] text-slate-400 mt-1 font-normal leading-relaxed">
                                          {alert.message}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* SECTION 3: ASPECTOS CLINICO-DEPORTIVOS A MEJORAR */}
                              <div className="p-6 md:p-8 space-y-6 border-l-4 border-l-brand-yellow bg-slate-950/50 rounded-2xl border border-white/5">
                                <div>
                                  <h2 className="text-[10px] sm:text-xs font-black text-brand-yellow uppercase tracking-[0.3em] mb-1">
                                    🎯 3. ASPECTOS CLÍNICO-DEPORTIVOS A MEJORAR
                                  </h2>
                                  <p className="text-xs text-slate-400 font-medium">
                                    Priorización de debilidades neuromusculares para corregir en primer término.
                                  </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {rpt.aspectsToImprove.map((asp, index) => (
                                    <div
                                      key={index}
                                      className="p-4 bg-slate-900/40 rounded-xl border border-white/5 flex gap-3"
                                    >
                                      <div className="w-1.5 h-1.5 rounded-full bg-brand-yellow mt-2 flex-shrink-0" />
                                      <div>
                                        <p className="text-xs font-black text-white uppercase tracking-tight">
                                          {asp.title}
                                        </p>
                                        <p className="text-[11px] text-slate-400 mt-1 font-normal leading-relaxed">
                                          {asp.desc}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* SECTION 4: PLAN DE ACCIÓN Y ENTRENAMIENTO */}
                              <div className="p-6 md:p-8 space-y-6 border-l-4 border-l-brand-blue bg-slate-950/50 rounded-2xl border border-white/5 font-sans">
                                <div>
                                  <h2 className="text-[10px] sm:text-xs font-black text-brand-blue uppercase tracking-[0.3em] mb-1">
                                    🛠️ 4. PLAN DE ACCIÓN Y SUGERENCIAS DE ENTRENAMIENTO
                                  </h2>
                                  <p className="text-xs text-slate-400 font-medium">
                                    Recomendaciones de microciclos diseñadas a la medida del estatus madurativo y aptitud física.
                                  </p>
                                </div>

                                <div className="space-y-4">
                                  {rpt.recommendations.map((rec, index) => (
                                    <div
                                      key={index}
                                      className="p-4 bg-slate-900/60 rounded-xl border border-white/5 space-y-2"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="w-5 h-5 rounded-full bg-brand-blue/15 text-brand-blue text-[10px] font-black flex items-center justify-center">
                                          {index + 1}
                                        </span>
                                        <h4 className="text-xs sm:text-sm font-black text-white uppercase tracking-tight leading-none">
                                          {rec.title}
                                        </h4>
                                      </div>
                                      <p className="text-[11px] text-slate-405 leading-relaxed font-normal pl-7">
                                        {rec.desc}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  ) : (
                    <>
                      <h2 className="text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-[0.3em] mb-4 sm:mb-8">
                        Evolución del Atleta
                      </h2>
                      <div className="h-60 sm:h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={athleteRes}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                              stroke="#1e293b"
                            />
                            <XAxis
                              dataKey="date"
                              stroke="#64748b"
                              fontSize={11}
                              tickFormatter={(str) =>
                                format(new Date(str), "dd/MM")
                              }
                            />
                            <YAxis stroke="#64748b" fontSize={11} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#0f172a",
                                border: "1px solid #334155",
                                borderRadius: "12px",
                              }}
                              itemStyle={{ color: "#fff" }}
                            />
                            <Line
                              type="monotone"
                              dataKey="value"
                              stroke="#2563eb"
                              strokeWidth={4}
                              dot={{ r: 6, fill: "#facc15", strokeWidth: 0 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </>
                  )}
                </Card>

                <Card className="p-0 overflow-hidden">
                  <div className="p-4 sm:p-8 border-b border-white/5">
                    <h2 className="text-[10px] sm:text-xs font-black text-white uppercase tracking-widest">
                      Registros Detallados
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-900/80 text-[8px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        <tr>
                          <th className="px-4 sm:px-8 py-3 sm:py-4">
                            Instrumento
                          </th>
                          <th className="px-2 sm:px-4 py-3 sm:py-4 text-center">
                            Valor
                          </th>
                          <th className="px-4 sm:px-8 py-3 sm:py-4 text-right">
                            Interpretación
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {athleteRes
                          .slice(-10)
                          .reverse()
                          .map((r) => {
                            const test = TEST_DEFINITIONS.find(
                              (t) => t.id === r.testId,
                            );
                            return (
                              <tr
                                key={r.id}
                                className="hover:bg-white/[0.02] transition-colors group"
                              >
                                <td className="px-4 sm:px-8 py-4 sm:py-5 font-sans">
                                  <p className="font-bold text-white group-hover:text-brand-blue transition-colors uppercase tracking-tighter text-xs sm:text-sm">
                                    {test?.name}
                                  </p>
                                  <p className="text-[9px] text-slate-600 font-mono">
                                    {format(new Date(r.date), "dd/MM/yyyy")}
                                  </p>
                                </td>
                                <td className="px-2 sm:px-4 py-4 sm:py-5 text-center font-black text-brand-yellow font-mono text-base sm:text-lg">
                                  {r.value}{" "}
                                  <span className="text-[9px] opacity-40 uppercase">
                                    {test?.unit}
                                  </span>
                                </td>
                                <td className="px-4 sm:px-8 py-4 sm:py-5 text-right font-medium text-slate-400 text-[10px] uppercase tracking-wider italic">
                                  "{r.interpretation}"
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- Main Layout ---

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-dark flex items-center justify-center flex-col gap-6">
        <Activity className="text-brand-blue animate-spin" size={64} />
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em]">
          Sincronizando con Firebase...
        </p>
      </div>
    );
  }

  if (!user) return <AuthView />;
  if (!club) return <OnboardingView />;

  return (
    <div className="h-screen w-screen bg-bg-dark flex overflow-hidden">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-72 bg-slate-950 border-r border-slate-900 flex-col h-full shadow-2xl z-50 flex-shrink-0">
        <div className="p-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <EvaClubLogo className="h-10 w-auto" />
            <div>
              <p className="text-[10px] font-black text-brand-yellow uppercase tracking-[0.3em] truncate max-w-[120px]">
                {club.name}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 py-8">
          <button
            onClick={() => setActiveTab("home")}
            className={cn(
              "nav-link w-full group",
              activeTab === "home" && "active",
            )}
          >
            <Home size={20} />
            <span className="font-black uppercase tracking-widest text-[11px]">
              Categorías
            </span>
          </button>
          <button
            onClick={() => setActiveTab("athletes")}
            className={cn(
              "nav-link w-full group",
              activeTab === "athletes" && "active",
            )}
          >
            <Users size={20} />
            <span className="font-black uppercase tracking-widest text-[11px]">
              Jugadoras
            </span>
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={cn(
              "nav-link w-full group",
              activeTab === "reports" && "active",
            )}
          >
            <BarChart3 size={20} />
            <span className="font-black uppercase tracking-widest text-[11px]">
              Informes
            </span>
          </button>
        </nav>

        <div className="p-6 bg-slate-900/50 m-4 rounded-3xl border border-white/5 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <img
              src={user?.photoURL || ""}
              alt="coach"
              className="w-10 h-10 rounded-xl border border-white/20 shadow-lg"
            />
            <div className="overflow-hidden">
              <p className="text-sm font-black text-white tracking-tight truncate uppercase">
                {user?.displayName}
              </p>
              <p className="text-[9px] font-bold text-brand-yellow uppercase">
                Head Coach
              </p>
            </div>
          </div>
          <button
            onClick={() => auth.signOut()}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-red-500/10 text-red-500 text-[10px] font-black uppercase tracking-widest hover:bg-red-500/20 transition-all"
          >
            <LogOut size={14} /> Salir
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 h-full flex flex-col overflow-hidden relative bg-bg-dark">
        {/* Mobile Header */}
        <header className="lg:hidden h-16 flex-shrink-0 flex justify-between items-center bg-bg-dark/80 backdrop-blur-xl px-4 border-b border-slate-900 overflow-hidden">
          <div className="flex items-center gap-3">
            <EvaClubLogo className="h-8 w-auto" />
            <div>
              <p className="text-[8px] font-black text-brand-yellow uppercase tracking-widest truncate max-w-[80px]">
                {club.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => auth.signOut()} className="text-slate-500">
              <LogOut size={18} />
            </button>
            <img
              src={user?.photoURL || ""}
              alt="user"
              className="w-9 h-9 rounded-xl border border-white/20"
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-10 pb-28 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {activeTab === "home" && (
                <HomeView
                  categories={categories}
                  athletes={athletes}
                  results={results}
                  onCategorySelect={(cat) => {
                    setSelectedCategory(cat || null);
                    setActiveTab("athletes");
                  }}
                  onQuickAdd={() => setIsAddingAthlete(true)}
                  onAddCategory={() => setIsAddingCategory(true)}
                />
              )}
              {activeTab === "athletes" && (
                <AthleteList
                  athletes={filteredAthletes}
                  category={selectedCategory}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  onAthleteSelect={(id) => {
                    setSelectedAthleteId(id);
                    setActiveTab("reports");
                  }}
                  onBack={() => {
                    setActiveTab("home");
                    setSelectedCategory(null);
                  }}
                />
              )}
              {activeTab === "reports" && (
                <AthleteReports
                  selectedAthleteId={selectedAthleteId}
                  athletes={athletes}
                  results={results}
                  isEvaluating={isEvaluating}
                  onStartEvaluation={() => setIsEvaluating(true)}
                  onStopEvaluation={() => setIsEvaluating(false)}
                  onAddResult={addResult}
                  onBack={() => setActiveTab("athletes")}
                  onNavigateHome={() => setActiveTab("home")}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 lg:hidden bg-slate-950/90 backdrop-blur-2xl border-t border-slate-800 flex justify-around items-center px-4 py-4 z-[60] shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
          <button
            onClick={() => setActiveTab("home")}
            className={cn(
              "p-2 rounded-2xl transition-all",
              activeTab === "home"
                ? "bg-brand-blue text-white shadow-lg shadow-blue-600/30"
                : "text-slate-500",
            )}
          >
            <Home size={22} />
          </button>
          <button
            onClick={() => setActiveTab("athletes")}
            className={cn(
              "p-2 rounded-2xl transition-all",
              activeTab === "athletes"
                ? "bg-brand-blue text-white shadow-lg shadow-blue-600/30"
                : "text-slate-500",
            )}
          >
            <Users size={22} />
          </button>
          <button
            onClick={() => setIsAddingAthlete(true)}
            className="bg-brand-yellow text-slate-950 w-14 h-14 rounded-2xl flex items-center justify-center -mt-10 shadow-2xl shadow-yellow-500/40 border-4 border-slate-950 active:scale-90 transition-all rotate-45 group"
          >
            <Plus size={28} className="-rotate-45 group-active:scale-110" />
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={cn(
              "p-2 rounded-2xl transition-all",
              activeTab === "reports"
                ? "bg-brand-blue text-white shadow-lg shadow-blue-600/30"
                : "text-slate-500",
            )}
          >
            <BarChart3 size={22} />
          </button>
        </nav>
      </main>

      {/* Global Modals */}
      {isAddingAthlete && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-300">
          <Card className="w-full max-w-lg p-8 bg-slate-900 border-slate-700 shadow-2xl animate-in zoom-in-95 duration-300">
            <h2 className="text-2xl font-black text-white mb-8 border-b-2 border-brand-yellow pb-2 inline-block uppercase tracking-tighter">
              NUEVO PERFIL
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                addAthlete({
                  name: formData.get("name") as string,
                  birthDate: formData.get("birthDate") as string,
                  sex: formData.get("sex") as "M" | "F",
                  category: formData.get("category") as string,
                  position: formData.get("position") as Position,
                  injuryHistory: formData.get("injuryHistory") as string,
                  observations: formData.get("observations") as string,
                });
              }}
              className="space-y-6"
            >
              <div className="grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Nombre Completo
                  </label>
                  <input
                    required
                    name="name"
                    className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl focus:border-brand-blue"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Nacimiento
                  </label>
                  <input
                    required
                    name="birthDate"
                    type="date"
                    className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Sexo
                  </label>
                  <select
                    name="sex"
                    className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl"
                  >
                    <option value="F">Femenino</option>
                    <option value="M">Masculino</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Posición
                  </label>
                  <select
                    name="position"
                    className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl"
                  >
                    <option value="Punta">Punta</option>
                    <option value="Central">Central</option>
                    <option value="Armador">Armador</option>
                    <option value="Opuesto">Opuesto</option>
                    <option value="Libero">Líbero</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Cat.
                  </label>
                  <select
                    name="category"
                    className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => setIsAddingAthlete(false)}
                  className="px-5 py-2 text-slate-400 font-bold border border-slate-700 rounded-xl hover:bg-white/5 transition-colors uppercase text-[10px] tracking-widest"
                >
                  Cerrar
                </button>
                <button type="submit" className="btn-secondary">
                  Generar Registro
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Add Category Modal */}
      {isAddingCategory && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-[110] animate-in fade-in duration-300">
          <Card className="w-full max-w-sm p-8 bg-slate-900 border-slate-700 shadow-2xl animate-in zoom-in-95 duration-300">
            <h2 className="text-2xl font-black text-white mb-6 border-b-2 border-brand-yellow pb-2 inline-block uppercase tracking-tighter">
              NUEVA CATEGORÍA
            </h2>
            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">
                  Nombre de la Categoría
                </label>
                <input
                  autoFocus
                  placeholder="Ej: Sub-17, Mayores..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl focus:border-brand-blue text-white"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newCategoryName) {
                      setCustomCategories((prev) => [...prev, newCategoryName]);
                      setNewCategoryName("");
                      setIsAddingCategory(false);
                    }
                  }}
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setIsAddingCategory(false)}
                  className="px-5 py-2 text-slate-400 font-bold border border-slate-700 rounded-xl hover:bg-white/5 transition-colors uppercase text-[10px] tracking-widest"
                >
                  Cancelar
                </button>
                <button
                  disabled={!newCategoryName}
                  onClick={() => {
                    setCustomCategories((prev) => [...prev, newCategoryName]);
                    setNewCategoryName("");
                    setIsAddingCategory(false);
                  }}
                  className="btn-secondary"
                >
                  Crear
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
