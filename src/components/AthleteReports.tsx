import React, { useState, useMemo, useEffect } from 'react';
import { jsPDF } from 'jspdf';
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
  Radar
} from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { 
  Plus, 
  Calendar, 
  ClipboardCheck, 
  Sparkles 
} from 'lucide-react';
import { cn } from '../lib/utils';
import { TEST_DEFINITIONS } from '../constants';
import { Athlete, TestResult } from '../types';

// Simple UI elements inline
interface CardProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({ children, className, onClick, id }) => (
  <div 
    id={id}
    onClick={onClick}
    className={cn("bg-slate-900/50 backdrop-blur-md rounded-3xl border border-white/5 p-6 shadow-xl", className)}
  >
    {children}
  </div>
);

const Badge = ({ children, variant = 'info' }: { children: React.ReactNode; variant?: 'success' | 'warning' | 'danger' | 'info' }) => {
  const styles = {
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    success: 'bg-green-500/10 text-green-400 border-green-500/20',
    warning: 'bg-yellow-500/10 text-brand-yellow border-yellow-500/20',
    danger: 'bg-red-500/10 text-red-400 border-red-500/20',
  };
  return (
    <span className={cn('px-2.5 py-0.5 rounded-full text-[9px] font-black border uppercase tracking-wider', styles[variant])}>
      {children}
    </span>
  );
};

// Age calculation helper
const calculateAge = (birthDate: string) => {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

// PDF generation helper
const downloadPDF = (athlete: Athlete, testResults: any[], dateString: string) => {
  const doc = new jsPDF();
  
  // Outer Border and Branding Accents
  doc.rect(5, 5, 200, 287, 'S');
  
  // Custom headers
  doc.setFillColor(11, 19, 41); // Deep slate-dark brand color
  doc.rect(5, 5, 200, 35, 'F');
  
  doc.setTextColor(250, 204, 21); // Yellow accent color
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('EVACLUB - RENDIMIENTO SQUAD', 12, 18);
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('SISTEMA PROFESIONAL DE EVALUACIÓN Y DESARROLLO DE ATLETAS', 12, 26);
  doc.text(`FECHA DE EVALUACIÓN: ${dateString}`, 12, 33);
  
  // Athlete Profile Details Table
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(10, 45, 190, 32, 'F');
  
  doc.setTextColor(15, 23, 42); // slate-900
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('PERFIL DE LA JUGADORA', 14, 52);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Nombre: ${athlete.name}`, 14, 59);
  doc.text(`Categoría: ${athlete.category}`, 14, 65);
  doc.text(`Posición: ${athlete.position}`, 14, 71);
  
  const birthDateFormatted = athlete.birthDate ? format(new Date(athlete.birthDate), 'dd/MM/yyyy') : '--';
  doc.text(`Fecha Nac: ${birthDateFormatted}`, 105, 59);
  doc.text(`Edad: ${calculateAge(athlete.birthDate)} años`, 105, 65);
  doc.text(`Historial Lesiones: ${athlete.injuryHistory || 'Ninguno'}`, 105, 71);
  
  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.line(10, 83, 200, 83);
  
  // Header Table
  doc.setFillColor(15, 23, 42);
  doc.rect(10, 88, 190, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('PRUEBA / TEST', 14, 93);
  doc.text('VALOR', 95, 93);
  doc.text('CLASIFICACIÓN E INTERPRETACIÓN', 120, 93);
  
  let yPosition = 101;
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  
  // Draw Rows
  testResults.forEach((res) => {
    const testDef = TEST_DEFINITIONS.find(t => t.id === res.testId);
    if (!testDef) return;
    
    // Check page height limit
    if (yPosition > 260) {
      doc.addPage();
      doc.rect(5, 5, 200, 287, 'S'); // Border on 2nd page
      yPosition = 15;
    }
    
    doc.setFont('Helvetica', 'bold');
    doc.text(testDef.name, 14, yPosition);
    doc.setFont('Helvetica', 'normal');
    
    // Values
    doc.setFont('Helvetica', 'bold');
    doc.text(`${res.value} ${testDef.unit}`, 95, yPosition);
    doc.setFont('Helvetica', 'normal');
    
    // Split and output the feedback text
    const interpretationText = `[${res.level?.toUpperCase()}] ${res.interpretation || ''}`;
    const splitText = doc.splitTextToSize(interpretationText, 72);
    doc.text(splitText, 120, yPosition);
    
    // Calculate space occupied
    const textHeight = splitText.length * 4;
    yPosition += Math.max(8, textHeight) + 4;
    
    // Zebra row line
    doc.setDrawColor(241, 245, 249);
    doc.line(10, yPosition - 2, 200, yPosition - 2);
    yPosition += 2;
  });
  
  // Diagnostic Categorization Section at Bottom
  if (yPosition > 230) {
    doc.addPage();
    doc.rect(5, 5, 200, 287, 'S');
    yPosition = 20;
  }
  
  doc.setFillColor(15, 23, 42);
  doc.rect(10, yPosition, 190, 32, 'F');
  
  doc.setTextColor(250, 204, 21);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('DIAGNÓSTICO INTEGRAL Y PLANIFICACIÓN INDIVIDUALIZADA', 14, yPosition + 7);
  
  // Generate a customized physical condition paragraph
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  
  let overallDiagnostics = `El perfil de ${athlete.name} expone `;
  if (testResults.some(r => r.testId === 'sj' && r.level === 'success') || testResults.some(r => r.testId === 'cmj' && r.level === 'success')) {
    overallDiagnostics += "elevada y destacada tasa de potencia dinámica elástica reactiva, clave para la ventaja de impacto y alcance vertical continuo en red. ";
  } else {
    overallDiagnostics += "áreas estratégicas a desarrollar para optimizar la fuerza de despegue vertical concéntrica y reactividad coordinada. ";
  }
  overallDiagnostics += "Se sugiere al cuerpo técnico instrumentar microciclos con pliometría, trabajo excéntrico de control lateral, y potenciar su recuperación intermitente aeróbica.";
  
  const splitDiagnostics = doc.splitTextToSize(overallDiagnostics, 182);
  doc.text(splitDiagnostics, 14, yPosition + 14);
  
  // Save PDF
  doc.save(`Informe_EvaClub_${athlete.name.replace(/\s+/g, '_')}_${dateString.replace(/\//g, '-')}.pdf`);
};

export interface AthleteReportsProps {
  athlete: Athlete | null;
  athleteRes: TestResult[];
  onBack: () => void;
  onStartEvaluation: () => void;
  getTestScore: (testId: string, value: number) => number;
}

export const AthleteReports: React.FC<AthleteReportsProps> = ({
  athlete,
  athleteRes,
  onBack,
  onStartEvaluation,
  getTestScore
}) => {
  // Extract all unique dates where tests were registered
  const uniqueDates = useMemo(() => {
    const dates = athleteRes.map(r => r.date.split('T')[0]);
    return (Array.from(new Set(dates)) as string[]).sort((a, b) => b.localeCompare(a));
  }, [athleteRes]);

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [compareDate, setCompareDate] = useState<string>('none');

  // Initialize selected date
  useEffect(() => {
    if (uniqueDates.length > 0) {
      setSelectedDate(uniqueDates[0]);
    }
  }, [uniqueDates]);

  // Adjust comparing date automatically when selectedDate changes to avoid overlaps
  useEffect(() => {
    if (compareDate === selectedDate) {
      setCompareDate('none');
    }
  }, [selectedDate, compareDate]);

  // Find results for selected date session
  const currentSessionResults = useMemo(() => {
    if (!selectedDate) return [];
    return athleteRes.filter(r => r.date.startsWith(selectedDate));
  }, [selectedDate, athleteRes]);

  // Find results for comparison date session
  const compareSessionResults = useMemo(() => {
    if (compareDate === 'none') return [];
    return athleteRes.filter(r => r.date.startsWith(compareDate));
  }, [compareDate, athleteRes]);

  // Compute radar averages
  const categoryAverages = useMemo(() => {
    const categories: ('Potencia' | 'Velocidad' | 'Agilidad' | 'Resistencia')[] = [
      'Potencia',
      'Velocidad',
      'Agilidad',
      'Resistencia'
    ];

    return categories.map(cat => {
      const testsInCat = TEST_DEFINITIONS.filter(t => t.category === cat);
      
      // Calculate selected date indicators average
      const currentTests = currentSessionResults.filter(r => testsInCat.some(t => t.id === r.testId));
      let currentAvg = 40; // Base baseline rating score
      if (currentTests.length > 0) {
        let currentSum = 0;
        currentTests.forEach(r => { currentSum += getTestScore(r.testId, r.value); });
        currentAvg = Math.round(currentSum / currentTests.length);
      }

      // Calculate comparison date indicator average
      let compareAvg = 40;
      let hasCompareValue = false;
      if (compareDate !== 'none') {
        const compTests = compareSessionResults.filter(r => testsInCat.some(t => t.id === r.testId));
        if (compTests.length > 0) {
          let compSum = 0;
          compTests.forEach(r => { compSum += getTestScore(r.testId, r.value); });
          compareAvg = Math.round(compSum / compTests.length);
          hasCompareValue = true;
        }
      }

      return {
        subject: cat,
        'Actual': currentAvg,
        'Comparación': hasCompareValue ? compareAvg : undefined,
        fullMark: 100
      };
    });
  }, [selectedDate, compareDate, currentSessionResults, compareSessionResults, getTestScore]);

  // Filter detailed history list
  const historyList = useMemo(() => {
    return [...athleteRes].sort((a, b) => b.date.localeCompare(a));
  }, [athleteRes]);

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-700 pb-24">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 md:gap-6 bg-slate-900/40 p-4 md:p-8 rounded-2xl md:rounded-3xl border border-white/5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-6 w-full md:w-auto">
          <div className="w-14 h-14 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-2xl lg:rounded-3xl bg-brand-yellow font-black text-slate-950 text-2xl sm:text-3xl lg:text-4xl shadow-2xl flex items-center justify-center border-4 lg:border-8 border-slate-900 flex-shrink-0">
            {athlete?.name[0]}
          </div>
          <div className="min-w-0">
            <p className="text-brand-yellow text-[9px] md:text-xs font-black tracking-[0.2em] md:tracking-[0.4em] mb-1 uppercase">REPORTE DE RENDIMIENTO</p>
            <h1 className="text-xl sm:text-3xl lg:text-4xl lg:text-5xl font-black text-white tracking-tight leading-none uppercase truncate">{athlete?.name}</h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-3">
              <Badge variant="info">{athlete?.category}</Badge>
              <div className="hidden sm:block h-4 w-[2px] bg-slate-700" />
              <span className="text-brand-blue font-black text-[10px] md:text-xs tracking-widest uppercase">{athlete?.position}</span>
              <div className="h-4 w-[2px] bg-slate-700" />
              <div className="flex items-center gap-3">
                 <div className="flex flex-col">
                    <span className="text-[8px] font-black text-slate-500 uppercase">Edad</span>
                    <span className="text-xs font-semibold text-white font-mono">{athlete ? calculateAge(athlete.birthDate) : '--'} años</span>
                 </div>
                 <div className="flex flex-col">
                    <span className="text-[8px] font-black text-slate-500 uppercase">Sexo</span>
                    <span className="text-xs font-semibold text-white">{athlete?.sex === 'M' ? 'MASCULINO' : 'FEMENINO'}</span>
                 </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
           <button onClick={onStartEvaluation} className="btn-secondary flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-black shadow-lg shadow-yellow-500/10 cursor-pointer">
              <Plus size={16} />
              NUEVO REGISTRO
           </button>
           <button onClick={onBack} className="btn-primary flex-1 sm:flex-none bg-white/5 text-slate-400 border border-white/5 hover:text-white uppercase text-[9px] tracking-widest font-black py-2 px-4 text-center cursor-pointer">
              VOLVER AL SQUAD
           </button>
        </div>
      </header>

      {uniqueDates.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/30 border-2 border-dashed border-slate-800 rounded-3xl">
          <ClipboardCheck className="mx-auto text-slate-600 mb-4 animate-bounce" size={48} />
          <h3 className="text-xl font-black text-white uppercase tracking-wider">Sin evaluaciones registradas</h3>
          <p className="text-xs text-slate-400 mt-2">Aún no hay tests de rendimiento muscular para esta jugadora. Registre su primera prueba.</p>
          <button onClick={onStartEvaluation} className="mt-6 btn-secondary px-6 py-3 text-xs cursor-pointer">COMENZAR REGISTRO</button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Diagnostic date control panel */}
          <div className="bg-slate-950 p-4 rounded-3xl border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3">
                <Calendar className="text-brand-yellow" size={18} />
                <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">Ver Evaluación del:</span>
                <select 
                  value={selectedDate} 
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-white font-bold text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-yellow font-mono cursor-pointer"
                >
                  {uniqueDates.map(d => (
                    <option key={d} value={d}>
                      {format(new Date(d + 'T12:00:00'), "dd 'de' MMMM, yyyy", { locale: es })}
                    </option>
                  ))}
                </select>
              </div>

              {uniqueDates.length > 1 && (
                <div className="flex items-center gap-3 border-t md:border-t-0 pt-3 md:pt-0 border-white/5">
                  <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">Comparar con:</span>
                  <select 
                    value={compareDate} 
                    onChange={(e) => setCompareDate(e.target.value)}
                    className="bg-slate-900 border border-slate-800 text-white font-bold text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-brand-yellow font-mono cursor-pointer"
                  >
                    <option value="none">-- NINGUNA --</option>
                    {uniqueDates.filter(d => d !== selectedDate).map(d => (
                      <option key={d} value={d}>
                        {format(new Date(d + 'T12:00:00'), 'dd/MM/yyyy')}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <button 
              onClick={() => {
                const displayDate = selectedDate ? format(new Date(selectedDate + 'T12:00:00'), 'dd/MM/yyyy') : '--';
                downloadPDF(athlete!, currentSessionResults, displayDate);
              }}
              className="w-full md:w-auto px-5 py-2.5 bg-brand-blue hover:bg-brand-blue/80 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 cursor-pointer"
            >
              Descargar Informe PDF
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
             {/* Left Column: Radar Capacities Chart */}
             <Card className="p-4 sm:p-6 lg:p-8 lg:col-span-4 bg-slate-950 flex flex-col items-center justify-between">
               <div className="w-full">
                 <h2 className="text-[10px] font-black text-slate-500 mb-6 border-l-4 border-brand-yellow pl-3 uppercase tracking-[0.3em] w-full">
                   Gráfico de Capacidades
                 </h2>
                 <p className="text-[10px] text-slate-400 mb-4 font-sans">
                   Niveles calculados en base a resultados {compareDate !== 'none' && '(Comparación activa)'}.
                 </p>
               </div>
               
               <div className="h-64 sm:h-72 w-full mb-4">
                 <ResponsiveContainer width="100%" height="100%">
                   <RadarChart cx="50%" cy="50%" outerRadius="75%" data={categoryAverages}>
                     <PolarGrid stroke="#1e293b" />
                     <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }} />
                     {/* Base Radar (Actual) */}
                     <Radar 
                       name="Actual" 
                       dataKey="Actual" 
                       stroke="#eab308" 
                       fill="#eab308" 
                       fillOpacity={0.35} 
                     />
                     {/* Comparative Radar (Overlaid if comparison active) */}
                     {compareDate !== 'none' && (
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
                   <h3 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3">Resumen de Sesión</h3>
                   <div className="grid grid-cols-2 gap-3">
                      <div className="text-center p-3 bg-slate-900 rounded-xl border border-white/5">
                         <p className="text-brand-blue font-black text-lg font-mono">{currentSessionResults.length}</p>
                         <p className="text-[8px] font-black text-slate-500 uppercase">Pruebas en Sesión</p>
                      </div>
                      <div className="text-center p-3 bg-slate-900 rounded-xl border border-white/5">
                         <p className="text-brand-yellow font-black text-sm uppercase">
                           {currentSessionResults.filter(r => r.level === 'success').length > 1 ? 'Forte' : 'Formativo'}
                         </p>
                         <p className="text-[8px] font-black text-slate-500 uppercase">Perfil Gral</p>
                      </div>
                   </div>
                 </div>
               </div>
             </Card>

             {/* Right Column: Historical details / Diagnosis */}
             <div className="lg:col-span-8 space-y-6 md:space-y-8">
               {/* Satisfies constraint: if it's the first evaluation, hide line chart and show beautiful complete categorization analysis instead */}
               {uniqueDates.length <= 1 ? (
                 <Card className="p-6 sm:p-8 border-t-8 border-brand-yellow">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-yellow-500/10 text-brand-yellow rounded-2xl border border-yellow-500/15">
                      <Sparkles size={24} className="animate-pulse text-brand-yellow" />
                    </div>
                    <div>
                      <h2 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">Categorización Completa de la Condición Física</h2>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-sans">Diagnóstico de rendimiento derivado de la primera evaluación de {athlete?.name}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {['Potencia', 'Velocidad', 'Agilidad', 'Resistencia'].map(cat => {
                      const testsInCat = TEST_DEFINITIONS.filter(t => t.category === cat);
                      const tests = currentSessionResults.filter(r => testsInCat.some(t => t.id === r.testId));
                      
                      let ratingLabel = 'Pendiente';
                      let labelStyle = 'text-slate-500 bg-slate-500/10 border-slate-500/20';
                      let descriptor = 'Aún no se han ingresado los tests correspondientes a esta capacidad para completar el análisis de la jugadora.';

                      if (tests.length > 0) {
                        const sum = tests.reduce((acc, curr) => acc + getTestScore(curr.testId, curr.value), 0);
                        const avg = Math.round(sum / tests.length);
                        
                        if (avg >= 80) {
                          ratingLabel = 'Excelencia / Competitivo';
                          labelStyle = 'text-green-400 bg-green-500/10 border-green-500/20';
                          descriptor = cat === 'Potencia' 
                            ? 'Fuerza elástica de salto de primer nivel. Excelente mecánica concéntrica y reactiva, facilitando bloqueos limpios y alturas de remate competitivas.'
                            : cat === 'Velocidad'
                            ? 'Aceleración rectilínea veloz y arranque vigoroso. Ideal para recuperaciones en zaga y cobertura defensiva.'
                            : cat === 'Agilidad'
                            ? 'Gran eficiencia excéntrica de control, facilitando fintas rápidas y recuperaciones en diagonal extremas.'
                            : 'Fondo de recuperación anaeróbico formidable para resistir rallies largos y mantener precisión técnica y lucidez bajo fatiga intensa.';
                        } else if (avg >= 55) {
                          ratingLabel = 'Funcional / Promedio';
                          labelStyle = 'text-brand-yellow bg-yellow-500/10 border-yellow-500/20';
                          descriptor = cat === 'Potencia'
                            ? 'Rango elástico regular. Se recomienda incorporar pliometría progresiva para acelerar la velocidad de amortiguación en saltos.'
                            : cat === 'Velocidad'
                            ? 'Aceleración ordinaria. Proponemos perfeccionar el despegue inicial dinámico para ganar centésimas valiosas en defensa.'
                            : cat === 'Agilidad'
                            ? 'Control adecuado de desaceleración lateral. Recomendable pulir transiciones de perfiles corporales.'
                            : 'Resistencia aeróbica básica adecuada. Trabajar series HIIT específicas para retrasar la acumulación de fatiga local.';
                        } else {
                          ratingLabel = 'Por Desarrollar / Bajo';
                          labelStyle = 'text-red-400 bg-red-400/10 border-red-400/20';
                          descriptor = cat === 'Potencia'
                            ? 'Déficit explosivo muscular. Requiere de manera prioritaria desarrollar base de fuerza concéntrica progresiva en sentadillas y tren inferior.'
                            : cat === 'Velocidad'
                            ? 'Salida estática lenta. Reentrenar salida baja activa y potencia reactiva del metatarso.'
                            : cat === 'Agilidad'
                            ? 'Coordinación dinámica multidireccional baja. Alto riesgo de esguinces por fatiga o pobre estabilidad articular.'
                            : 'Umbral temprano de agotamiento cardiovascular. Genera pérdidas tempranas de concentración y precisión de golpe en el tercer set.';
                        }
                      }

                      return (
                        <div key={cat} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-3">
                          <div className="flex justify-between items-start">
                            <span className="text-xs font-black text-white uppercase tracking-wider">{cat}</span>
                            <span className={cn("text-[8px] font-black border uppercase px-2.5 py-1 rounded-full", labelStyle)}>
                              {ratingLabel}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-400 leading-relaxed font-normal">
                            {descriptor}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                 </Card>
               ) : (
                 /* Multiple profiles saved: Display Evolution graph */
                 <Card className="p-6 sm:p-8">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h2 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">Evolución del Atleta</h2>
                        <p className="text-[10px] text-slate-400 mt-0.5">Visualización del progreso longitudinal histórico del deportista</p>
                      </div>
                      <Badge variant="success">Historial Activo</Badge>
                    </div>
                    <div className="h-60 sm:h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={[...athleteRes].sort((a,b) => a.date.localeCompare(b.date))}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                          <XAxis 
                            dataKey="date" 
                            stroke="#64748b" 
                            fontSize={10} 
                            tickFormatter={(str) => format(new Date(str), 'dd/MM')} 
                          />
                          <YAxis stroke="#64748b" fontSize={10} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }}
                            itemStyle={{ color: '#fff' }}
                            labelStyle={{ color: '#94a3b8', fontSize: 10 }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="value" 
                            stroke="#eab308" 
                            strokeWidth={3} 
                            dot={{ r: 5, fill: '#2563eb', strokeWidth: 0 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                 </Card>
               )}

               {/* Detailed Session records with Comparison values */}
               <Card className="p-0 overflow-hidden border border-white/5 bg-slate-950">
                 <div className="p-4 sm:p-6 border-b border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-slate-900/40">
                   <div>
                     <h2 className="text-xs font-black text-white uppercase tracking-widest">Registros de Evaluación</h2>
                     <p className="text-[9px] text-slate-400 mt-0.5 font-sans">
                       {selectedDate ? `Mostrando pruebas registradas el ${format(new Date(selectedDate + 'T12:00:00'), 'dd/MM/yyyy')}` : ''}
                     </p>
                   </div>
                   {compareDate !== 'none' && (
                     <Badge variant="info">
                       Comparando con: {format(new Date(compareDate + 'T12:00:00'), 'dd/MM/yyyy')}
                     </Badge>
                   )}
                 </div>
                 <div className="overflow-x-auto">
                   <table className="w-full text-left">
                     <thead className="bg-slate-950/80 text-[8px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-900">
                       <tr>
                         <th className="px-5 py-3.5">Prueba o Instrumento</th>
                         <th className="px-4 py-3.5 text-center">Valor Elegido</th>
                         {compareDate !== 'none' && <th className="px-4 py-3.5 text-center">Valor Comparativo</th>}
                         {compareDate !== 'none' && <th className="px-4 py-3.5 text-center">Diferencia</th>}
                         <th className="px-5 py-3.5 text-right">Interpretación Detallada</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-800/40">
                       {currentSessionResults.map(r => {
                         const test = TEST_DEFINITIONS.find(t => t.id === r.testId);
                         if (!test) return null;
                         
                         // Find comparative record
                         const compRecord = compareSessionResults.find(c => c.testId === r.testId);
                         const diff = compRecord ? Number((r.value - compRecord.value).toFixed(2)) : null;
                         
                         return (
                           <tr key={r.id} className="hover:bg-white/[0.01] transition-colors group">
                             <td className="px-5 py-4 font-sans">
                               <p className="font-bold text-white group-hover:text-brand-blue transition-colors uppercase tracking-tight text-xs sm:text-sm">{test.name}</p>
                               <span className="text-[8.5px] font-black text-slate-500 uppercase font-sans">{test.category}</span>
                             </td>
                             
                             <td className="px-4 py-4 text-center font-black text-brand-yellow font-mono text-sm sm:text-base">
                               {r.value} <span className="text-[9px] opacity-45 uppercase font-sans ml-0.5">{test.unit}</span>
                             </td>

                             {compareDate !== 'none' && (
                               <td className="px-4 py-4 text-center font-black text-slate-400 font-mono text-sm">
                                 {compRecord ? `${compRecord.value} ` : '--'} 
                                 {compRecord && <span className="text-[8px] opacity-40 uppercase font-sans">{test.unit}</span>}
                               </td>
                             )}

                             {compareDate !== 'none' && (
                               <td className="px-4 py-4 text-center font-mono text-xs font-bold">
                                 {diff !== null ? (
                                   <span className={cn(
                                     "px-2 py-0.5 rounded-md",
                                     diff > 0 ? "text-green-400 bg-green-500/10" : 
                                     diff < 0 ? "text-red-400 bg-red-400/10" : "text-slate-400 bg-slate-800"
                                   )}>
                                     {diff > 0 ? `+${diff}` : diff}
                                   </span>
                                 ) : '--'}
                               </td>
                             )}

                             <td className="px-5 py-4 text-right">
                               <span className={cn(
                                 "inline-block px-2 text-[8px] font-black uppercase rounded-full mb-1",
                                 r.testId === 'phv' ? (
                                   r.value < -1.0 ? "text-blue-400 bg-blue-500/5 border border-blue-500/10" :
                                   r.value <= 1.0 ? "text-brand-yellow bg-yellow-500/5 border border-yellow-500/10" :
                                   "text-green-400 bg-green-500/5 border border-green-500/10"
                                 ) : (
                                   r.level === 'success' ? "text-green-400 bg-green-500/5 border border-green-500/10" :
                                   r.level === 'warning' ? "text-brand-yellow bg-yellow-500/5 border border-yellow-500/10" :
                                   "text-red-400 bg-red-400/5 border border-red-400/10"
                                 )
                               )}>
                                 {r.testId === 'phv' ? (
                                   r.value < -1.0 ? 'Pre-puberal' : r.value <= 1.0 ? 'Circum-puberal' : 'Post-puberal'
                                 ) : (
                                   r.level === 'success' ? 'Élite' : r.level === 'warning' ? 'Promedio' : 'Bajo'
                                 )}
                               </span>
                               <p className="text-[10px] text-slate-400 leading-normal italic font-medium max-w-xs ml-auto font-sans">
                                 "{r.interpretation}"
                               </p>
                             </td>
                           </tr>
                         );
                       })}
                     </tbody>
                   </table>
                 </div>
               </Card>
               
               {/* Clean evaluation logs history navigation */}
               <Card className="p-6 bg-slate-950 border border-white/5">
                 <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">Muro Completo de Registros Históricos</h3>
                 <div className="flow-root max-h-56 overflow-y-auto pr-3 space-y-3">
                   {historyList.map(item => {
                     const testDef = TEST_DEFINITIONS.find(t => t.id === item.testId);
                     return (
                       <div key={item.id} className="flex justify-between items-center bg-slate-900 p-3 rounded-2xl border border-slate-850">
                         <div className="flex flex-col">
                           <span className="text-xs font-bold text-white uppercase">{testDef?.name || 'Test'}</span>
                           <span className="text-[8.5px] text-slate-500">{format(new Date(item.date), 'dd/MM/yyyy HH:mm')}</span>
                         </div>
                         <div className="flex items-center gap-3">
                           <span className="font-mono text-sm font-black text-brand-yellow">{item.value} {testDef?.unit}</span>
                           <span className={cn(
                             "text-[8px] font-black border uppercase px-2 py-0.5 rounded-full",
                             item.testId === 'phv' ? (
                               item.value < -1.0 ? "text-blue-400 bg-blue-500/10 border-blue-500/20" :
                               item.value <= 1.0 ? "text-brand-yellow bg-yellow-500/10 border-yellow-500/20" :
                               "text-green-400 bg-green-500/10 border-green-500/20"
                             ) : (
                               item.level === 'success' ? "text-green-400 bg-green-500/10 border-green-500/20" :
                               item.level === 'warning' ? "text-brand-yellow bg-yellow-500/10 border-yellow-500/20" :
                               "text-red-400 bg-red-400/10 border-red-400/20"
                             )
                           )}>
                             {item.testId === 'phv' ? (
                               item.value < -1.0 ? 'Pre-puberal' : item.value <= 1.0 ? 'Circum-puberal' : 'Post-puberal'
                             ) : (
                               item.level === 'success' ? 'Élite' : item.level === 'warning' ? 'Promedio' : 'Bajo'
                             )}
                           </span>
                         </div>
                       </div>
                     )
                   })}
                 </div>
               </Card>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};
