export type Position = 'Armador' | 'Punta' | 'Central' | 'Opuesto' | 'Libero' | 'Universal';

export interface Athlete {
  id: string;
  name: string;
  birthDate: string;
  sex: 'M' | 'F';
  category: string;
  position: Position;
  injuryHistory: string;
  observations: string;
  createdAt: string;
}

export type TestCategory = 
  | 'Potencia' 
  | 'Velocidad' 
  | 'Agilidad' 
  | 'Resistencia' 
  | 'Prevención' 
  | 'Fuerza' 
  | 'Flexibilidad'
  | 'Antropometría'
  | 'Madurez Biológica';

export interface TestDefinition {
  id: string;
  name: string;
  category: TestCategory;
  objective: string;
  materials: string[];
  protocol: string[];
  unit: string;
  interpretationRules: {
    min: number;
    max: number;
    label: string;
    feedback: string;
    level: 'danger' | 'warning' | 'success' | 'info';
  }[];
}

export interface TestResult {
  id: string;
  athleteId: string;
  testId: string;
  date: string;
  value: number;
  secondaryValues?: Record<string, number>; // e.g. Left leg vs Right leg
  observations?: string;
  interpretation?: string;
  level?: 'danger' | 'warning' | 'success' | 'info';
}

export interface Alert {
  id: string;
  athleteId: string;
  type: 'asymmetry' | 'lesion_risk' | 'mobility' | 'stability' | 'fatigue';
  message: string;
  severity: 'low' | 'medium' | 'high';
  date: string;
}
