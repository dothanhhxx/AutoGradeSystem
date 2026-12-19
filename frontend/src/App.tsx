import React, { useState, useEffect } from 'react';
import {
  Play,
  Layers,
  Settings,
  XCircle,
  Download,
  ChevronRight,
  CheckCircle2,
  AlertOctagon,
  HelpCircle,
  Info,
  FlaskConical,
  LayoutDashboard,
  Wand2,
  Copy,
  Check,
  FileSpreadsheet,
  Radio,
  ExternalLink,
  Plus,
  RotateCcw,
  FileDown,
  ArrowRight,
  Search,
  Leaf,
  Droplets,
  AlertTriangle,
  PenLine,
  Zap,
  Activity,
  GitCompareArrows,
  KeyRound,
  GraduationCap,
  SpellCheck2,
  Puzzle,
  MessageSquareText,
  BrainCircuit,
  ClipboardCheck,
  Gauge,
  BarChart3,
  Award,
  Waypoints,
  FileCheck2,
  ListChecks,
  ScanSearch,
  Users,
  Sigma,
  FileCode2,
  SlidersHorizontal,
  Server,
  ShieldCheck,
} from 'lucide-react';

import type {
  GradingResult,
  Weights,
  BatchItem,
  SystemThresholds,
  TabId,
  HealthStatus,
  ResearchConfig,
  AblationRow,
  SessionStats,
} from './types';

import {
  DEFAULT_WEIGHTS,
  WEIGHT_PRESETS,
  DEFAULT_THRESHOLDS,
  simulateGrading,
  calculateLocalGrade,
} from './mockData';

import {
  ScoreGauge,
  FeatureBar,
  EvaluationTrendChart,
  MiniSparkline,
} from './components/GlassVisuals';

// shadcn/ui components
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyMedia,
} from '@/components/ui/empty';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// ─── Score Helpers ────────────────────────────────────────────────────────────

const getScoreBadgeVariant = (score: number): { label: string; className: string } => {
  if (score >= 80) {
    return { label: 'Excellent', className: 'status-pass-badge' };
  }
  if (score >= 55) {
    return { label: 'Partially Correct', className: 'status-warn-badge' };
  }
  return { label: 'Needs Work', className: 'status-danger-badge' };
};

const getTagBadgeStyle = (tag: string): string => {
  switch (tag) {
    case 'Correct':
      return 'status-pass-badge';
    case 'Partially Correct':
      return 'status-warn-badge';
    case 'Incorrect':
    case 'Factual Error':
    case 'Logical Error':
      return 'status-danger-badge';
    case 'Missing Concepts':
      return 'status-info-badge';
    case 'Grammar Error':
    case 'Off-Topic':
      return 'status-warn-badge';
    default:
      return 'status-neutral-badge';
  }
};

const getTagIcon = (tag: string) => {
  switch (tag) {
    case 'Correct':
      return <CheckCircle2 className="size-3 shrink-0" strokeWidth={2.25} />;
    case 'Partially Correct':
      return <Info className="size-3 shrink-0" strokeWidth={2.25} />;
    case 'Incorrect':
      return <XCircle className="size-3 shrink-0" strokeWidth={2.25} />;
    case 'Factual Error':
    case 'Logical Error':
      return <AlertOctagon className="size-3 shrink-0" strokeWidth={2.25} />;
    default:
      return <HelpCircle className="size-3 shrink-0" strokeWidth={1.75} />;
  }
};

// ─── Pipeline Showcase Data (Static Metadata matching System Architecture) ────

const PIPELINE_STAGES = [
  {
    step: '01',
    name: 'Semantic Similarity',
    model: 'princeton-nlp/sup-simcse-roberta-large',
    desc: 'Sentence embedding cosine similarity aligned with human grading.',
    badge: 'Embedding',
    icon: GitCompareArrows,
    stageClass: 'icon-stage-semantic',
    colorVar: 'var(--criterion-semantic)',
    latency: '14ms',
    sparkline: [64, 68, 71, 70, 74, 77, 81],
    tone: 'lime' as const,
  },
  {
    step: '02',
    name: 'Keyword Coverage',
    model: 'all-MiniLM-L6-v2 (KeyBERT)',
    desc: 'N-gram key concept extraction ensuring domain vocabulary coverage.',
    badge: 'Vocabulary',
    icon: KeyRound,
    stageClass: 'icon-stage-coverage',
    colorVar: 'var(--criterion-coverage)',
    latency: '9ms',
    sparkline: [60, 62, 67, 66, 70, 72, 74],
    tone: 'lime' as const,
  },
  {
    step: '03',
    name: 'Academic Formality',
    model: 'cointegrated/roberta-base-formality',
    desc: 'Evaluates tone formality and filters casual or slang responses.',
    badge: 'Style',
    icon: GraduationCap,
    stageClass: 'icon-stage-formality',
    colorVar: 'var(--criterion-formality)',
    latency: '7ms',
    sparkline: [70, 71, 69, 72, 71, 73, 75],
    tone: 'ember' as const,
  },
  {
    step: '04',
    name: 'Grammar & CoLA',
    model: 'textattack/roberta-base-CoLA',
    desc: 'Linguistic acceptability check flagging syntax and punctuation issues.',
    badge: 'Syntax',
    icon: SpellCheck2,
    stageClass: 'icon-stage-grammar',
    colorVar: 'var(--criterion-grammar)',
    latency: '8ms',
    sparkline: [66, 68, 67, 71, 70, 73, 73],
    tone: 'ember' as const,
  },
  {
    step: '05',
    name: 'Logical Coherence (NLI)',
    model: 'cross-encoder/nli-deberta-v3-base',
    desc: 'Bidirectional entailment and contradiction guard against false claims.',
    badge: 'Logic',
    icon: Puzzle,
    stageClass: 'icon-stage-logic',
    colorVar: 'var(--criterion-logic)',
    latency: '12ms',
    sparkline: [58, 62, 65, 64, 69, 72, 76],
    tone: 'lime' as const,
  },
  {
    step: '06',
    name: 'Feedback Synthesis',
    model: 'Qwen/Qwen2.5-3B-Instruct (4-bit NF4)',
    desc: 'Synthesizes model signals into actionable diagnostic explanations.',
    badge: 'Reasoning',
    icon: MessageSquareText,
    stageClass: 'icon-stage-synthesis',
    colorVar: 'var(--accent-ember)',
    latency: '4-bit NF4',
    sparkline: [62, 66, 69, 72, 73, 75, 78],
    tone: 'ember' as const,
  },
];

// ─── Main Application ─────────────────────────────────────────────────────────

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [isLive, setIsLive] = useState<boolean>(false);
  const [apiUrl, setApiUrl] = useState<string>('http://127.0.0.1:8000');
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>({
    status: 'healthy',
    device: 'Client Sim',
    models_loaded: true,
  });

  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [activePreset, setActivePreset] = useState<string>('balanced');
  const [thresholds] = useState<SystemThresholds>(DEFAULT_THRESHOLDS);

  // Single Grader state
  const [singleContext, setSingleContext] = useState<string>(
    'Photosynthesis is the process by which green plants and some organisms use sunlight to synthesize nutrients from carbon dioxide and water.'
  );
  const [singleQuestion, setSingleQuestion] = useState<string>(
    'Explain the process of photosynthesis and its primary biological importance.'
  );
  const [singleReference, setSingleReference] = useState<string>(
    'Photosynthesis converts sunlight, carbon dioxide, and water into glucose and oxygen using chlorophyll. It provides chemical energy for plants and oxygen for aerobic respiration.'
  );
  const [singleStudent, setSingleStudent] = useState<string>(
    'Plants use sunlight, CO2, and water to make glucose and oxygen through chlorophyll. This process provides food and releases oxygen into the atmosphere.'
  );
  const [singleResult, setSingleResult] = useState<GradingResult | null>(null);
  const [isGradingSingle, setIsGradingSingle] = useState<boolean>(false);
  const [singleError, setSingleError] = useState<string | null>(null);
  const [activeBenchmark, setActiveBenchmark] = useState<string>('photosynthesis');
  const [copiedFeedback, setCopiedFeedback] = useState<boolean>(false);

  // Batch Grader state
  const [batchQuestion, setBatchQuestion] = useState<string>(
    'Explain the process of photosynthesis and its primary biological importance.'
  );
  const [batchReference, setBatchReference] = useState<string>(
    'Photosynthesis converts sunlight, carbon dioxide, and water into glucose and oxygen using chlorophyll. It produces food and oxygen.'
  );
  const [batchRawInput, setBatchRawInput] = useState<string>(
    `Alice: Plants use sunlight, carbon dioxide, and water to make glucose and release oxygen via chlorophyll.\nBob: Plants require sunlight and water to produce food. They release oxygen gas into the air.\nCharlie: Animals eat plants to absorb solar energy directly from chlorophyll pigments.\nDavid: Sunlight and water create green leaves.`
  );
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [isGradingBatch, setIsGradingBatch] = useState<boolean>(false);
  const [selectedBatchItem, setSelectedBatchItem] = useState<BatchItem | null>(null);
  const [batchFilter, setBatchFilter] = useState<'all' | 'correct' | 'partial' | 'incorrect'>('all');
  const [batchSearch, setBatchSearch] = useState<string>('');

  // Research state
  const [researchConfig, setResearchConfig] = useState<ResearchConfig | null>(null);
  const [ablationResults, setAblationResults] = useState<AblationRow[]>([]);
  const [ablationLatex, setAblationLatex] = useState<string>('');
  const [isRunningAblation, setIsRunningAblation] = useState<boolean>(false);
  const [ablationCachePath, setAblationCachePath] = useState<string>('./cache/features.pkl');
  const [ablationError, setAblationError] = useState<string | null>(null);
  const [ablationSeed, setAblationSeed] = useState<number>(42);
  const [copiedLatex, setCopiedLatex] = useState<boolean>(false);

  // Stats
  const [stats, setStats] = useState<SessionStats>({
    totalGraded: 4,
    averageGrade: 78.5,
    correctCount: 2,
    partialCount: 1,
    incorrectCount: 1,
  });

  // Health check
  const checkHealth = async () => {
    try {
      const res = await fetch(`${apiUrl}/health`);
      if (res.ok) {
        const data: HealthStatus = await res.json();
        setHealthStatus(data);
      } else {
        setHealthStatus({ status: 'offline', device: 'None', models_loaded: false });
      }
    } catch {
      setHealthStatus({ status: 'offline', device: 'None', models_loaded: false });
    }
  };

  useEffect(() => {
    let active = true;
    if (isLive) {
      fetch(`${apiUrl}/health`)
        .then((res) => (res.ok ? res.json() : { status: 'offline', device: 'None', models_loaded: false }))
        .then((data: HealthStatus) => {
          if (active) setHealthStatus(data);
        })
        .catch(() => {
          if (active) setHealthStatus({ status: 'offline', device: 'None', models_loaded: false });
        });
    }
    return () => {
      active = false;
    };
  }, [isLive, apiUrl]);

  useEffect(() => {
    let active = true;
    if (activeTab === 'research' && isLive) {
      fetch(`${apiUrl}/research/config`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) setResearchConfig(data);
        })
        .catch(() => {
          if (active) setResearchConfig(null);
        });
    }
    return () => {
      active = false;
    };
  }, [activeTab, isLive, apiUrl]);

  // Recalculate helper
  const recalculateSingle = async (nw: Weights) => {
    if (!singleResult) return;
    if (isLive) {
      try {
        const res = await fetch(`${apiUrl}/grade/recalculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ metrics: singleResult.metrics, weights: nw }),
        });
        if (res.ok) {
          const data = await res.json();
          setSingleResult((prev) =>
            prev ? { ...prev, metrics: { ...prev.metrics, final_grade: data.new_grade } } : null
          );
        }
      } catch {
        const g = calculateLocalGrade(singleResult.metrics, nw);
        setSingleResult((prev) =>
          prev ? { ...prev, metrics: { ...prev.metrics, final_grade: g } } : null
        );
      }
    } else {
      const g = calculateLocalGrade(singleResult.metrics, nw);
      setSingleResult((prev) =>
        prev ? { ...prev, metrics: { ...prev.metrics, final_grade: g } } : null
      );
    }
  };

  const handlePresetChange = (presetName: string) => {
    setActivePreset(presetName);
    if (WEIGHT_PRESETS[presetName]) {
      const nw = WEIGHT_PRESETS[presetName];
      setWeights(nw);
      if (singleResult) recalculateSingle(nw);
    }
  };

  const handleWeightChange = (key: keyof Weights, value: number) => {
    setActivePreset('custom');
    const nw = { ...weights, [key]: Math.round(value * 100) / 100 };
    setWeights(nw);
    if (singleResult) recalculateSingle(nw);
  };

  const updateStats = (score: number, tags: string[]) => {
    setStats((prev) => {
      const nt = prev.totalGraded + 1;
      return {
        totalGraded: nt,
        averageGrade:
          Math.round(((prev.averageGrade * prev.totalGraded + score) / nt) * 100) / 100,
        correctCount: prev.correctCount + (tags.includes('Correct') ? 1 : 0),
        partialCount: prev.partialCount + (tags.includes('Partially Correct') ? 1 : 0),
        incorrectCount:
          prev.incorrectCount +
          (!tags.includes('Correct') && !tags.includes('Partially Correct') ? 1 : 0),
      };
    });
  };

  const handleGradeSingle = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!singleQuestion.trim() || !singleReference.trim() || !singleStudent.trim()) return;

    setIsGradingSingle(true);
    setSingleError(null);

    if (isLive) {
      try {
        const res = await fetch(`${apiUrl}/grade`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            context: singleContext,
            question: singleQuestion,
            reference: singleReference,
            student: singleStudent,
            weights,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setSingleResult(data.data);
            updateStats(data.data.metrics.final_grade, data.data.feedback.tags);
          } else {
            setSingleError(data.error || 'Evaluation failed on server.');
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          setSingleError(errData.detail || `Server error (${res.status})`);
        }
      } catch {
        setSingleError('Cannot connect to Live API. Check if uvicorn is running on port 8000.');
      } finally {
        setIsGradingSingle(false);
      }
    } else {
      setTimeout(() => {
        try {
          const r = simulateGrading(
            singleContext,
            singleQuestion,
            singleReference,
            singleStudent,
            weights
          );
          setSingleResult(r);
          updateStats(r.metrics.final_grade, r.feedback.tags);
        } catch {
          setSingleError('Simulation evaluation failed.');
        } finally {
          setIsGradingSingle(false);
        }
      }, 650);
    }
  };

  const handleGradeBatch = async () => {
    if (!batchRawInput.trim()) return;
    setIsGradingBatch(true);
    setSelectedBatchItem(null);

    const lines = batchRawInput.split('\n').filter((l) => l.trim());
    const items: BatchItem[] = lines.map((line, idx) => {
      let id = `Student ${idx + 1}`;
      let student = line;
      const ci = line.indexOf(':');
      if (ci > 0 && ci < 30) {
        id = line.substring(0, ci).trim();
        student = line.substring(ci + 1).trim();
      }
      return {
        id,
        context: '',
        question: batchQuestion,
        reference: batchReference,
        student,
        status: 'grading',
      };
    });
    setBatchItems(items);

    if (isLive) {
      try {
        const res = await fetch(`${apiUrl}/grade/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((i) => ({
              context: i.context,
              question: i.question,
              reference: i.reference,
              student: i.student,
            })),
            weights,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.data.results) {
            setBatchItems((prev) =>
              prev.map((item, idx) => ({
                ...item,
                status: 'success',
                result: data.data.results[idx],
              }))
            );
          } else {
            throw new Error(data.message || 'Batch evaluation error');
          }
        } else {
          throw new Error(`HTTP ${res.status}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Batch grading error';
        setBatchItems((prev) => prev.map((item) => ({ ...item, status: 'failed', error: msg })));
      } finally {
        setIsGradingBatch(false);
      }
    } else {
      for (let i = 0; i < items.length; i++) {
        await new Promise((r) => setTimeout(r, 280));
        const res = simulateGrading('', items[i].question, items[i].reference, items[i].student, weights);
        setBatchItems((prev) => {
          const u = [...prev];
          u[i] = { ...u[i], status: 'success', result: res };
          return u;
        });
      }
      setIsGradingBatch(false);
    }
  };

  const [pingLatency, setPingLatency] = useState<number | null>(null);

  const testPing = async () => {
    const t0 = performance.now();
    await checkHealth();
    const t1 = performance.now();
    setPingLatency(Math.round(t1 - t0));
  };

  const handleClearWorkspace = () => {
    setSingleContext('');
    setSingleQuestion('');
    setSingleReference('');
    setSingleStudent('');
    setSingleResult(null);
    setSingleError(null);
    setActiveBenchmark('custom');
  };

  const handleCopyFeedback = () => {
    if (!singleResult) return;
    const content = `[AutoGrade Diagnostic Feedback]\nScore: ${Math.round(singleResult.metrics.final_grade)}/100\nTags: ${singleResult.feedback.tags.join(', ')}\n\nExplanation:\n${singleResult.feedback.explanation}\n\nRecommendation:\n${singleResult.feedback.suggestion}`;
    navigator.clipboard.writeText(content);
    setCopiedFeedback(true);
    setTimeout(() => setCopiedFeedback(false), 2000);
  };

  const handleInspectBatchInWorkspace = (item: BatchItem) => {
    setSingleQuestion(item.question);
    setSingleReference(item.reference);
    setSingleStudent(item.student);
    setSingleContext(item.context || '');
    if (item.result) {
      setSingleResult(item.result);
    } else {
      setSingleResult(null);
    }
    setActiveBenchmark('custom');
    setActiveTab('single');
  };

  const handleNormalizeWeights = () => {
    setActivePreset('balanced');
    setWeights(DEFAULT_WEIGHTS);
    if (singleResult) recalculateSingle(DEFAULT_WEIGHTS);
  };

  const downloadLatex = () => {
    if (!ablationLatex) return;
    const blob = new Blob([ablationLatex], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ablation_study_table.tex';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadAblationJson = () => {
    if (!ablationResults.length) return;
    const blob = new Blob([JSON.stringify(ablationResults, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ablation_study_results.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleLoadSample = (
    topic: 'photosynthesis' | 'watercycle' | 'contradiction' | 'informal'
  ) => {
    setActiveBenchmark(topic);
    if (topic === 'photosynthesis') {
      setSingleQuestion('Explain the process of photosynthesis and its primary biological importance.');
      setSingleReference(
        'Photosynthesis converts sunlight, carbon dioxide, and water into glucose and oxygen using chlorophyll. It provides chemical energy for plants and oxygen for aerobic respiration.'
      );
      setSingleStudent(
        'Plants use sunlight, CO2, and water to make glucose and oxygen through chlorophyll. This process provides food and releases oxygen into the atmosphere.'
      );
      setBatchQuestion('Explain the process of photosynthesis.');
      setBatchReference(
        'Photosynthesis converts sunlight, carbon dioxide, and water into glucose and oxygen using chlorophyll.'
      );
      setBatchRawInput(
        `Alice: Plants use sunlight, carbon dioxide, and water to make glucose and release oxygen via chlorophyll.\nBob: Plants require sunlight and water to produce food. They release oxygen gas.\nCharlie: Animals eat plants to absorb chemical energy created by chloroplasts.\nDavid: Green plants grow with sunlight.`
      );
    } else if (topic === 'watercycle') {
      setSingleQuestion('Describe the water cycle and explain how solar heat drives it.');
      setSingleReference(
        'The water cycle describes the continuous movement of water on, above, and below Earth surface. Solar radiation evaporates water from oceans, creating vapor that condenses into clouds and falls as precipitation.'
      );
      setSingleStudent(
        'Water evaporates from oceans due to solar heat, condenses to form clouds in the sky, and then precipitates back to the surface as rain.'
      );
      setBatchQuestion('Describe the water cycle.');
      setBatchReference(
        'The water cycle is the continuous movement where water evaporates, condenses into clouds, and falls as precipitation.'
      );
      setBatchRawInput(
        `John: Water evaporates from oceans, condenses into clouds, and precipitates back to Earth.\nSarah: Evaporation, condensation, and precipitation drive continuous hydrological movement.\nKevin: Water heats up and goes up then rains many times.\nEmma: Rain comes from clouds in the sky.`
      );
    } else if (topic === 'contradiction') {
      setSingleQuestion('Explain the process of photosynthesis and its primary biological importance.');
      setSingleReference(
        'Photosynthesis converts sunlight, carbon dioxide, and water into glucose and oxygen using chlorophyll. It provides chemical energy for plants and oxygen for aerobic respiration.'
      );
      setSingleStudent(
        'Animals eat plants to perform photosynthesis and destroy oxygen gas instead of releasing it into the atmosphere.'
      );
    } else if (topic === 'informal') {
      setSingleQuestion('Explain the process of photosynthesis and its primary biological importance.');
      setSingleReference(
        'Photosynthesis converts sunlight, carbon dioxide, and water into glucose and oxygen using chlorophyll. It provides chemical energy for plants and oxygen for aerobic respiration.'
      );
      setSingleStudent(
        'plants do stuff with the sun and water to make food bro, it gives energy to things and smells like leaves.'
      );
    }
  };

  const handleExportCSV = () => {
    if (!batchItems.length) return;
    let csv = 'data:text/csv;charset=utf-8,Student,Answer,Grade,Correctness,Explanation\n';
    batchItems.forEach((item) => {
      const ans = `"${item.student.replace(/"/g, '""')}"`;
      const grade = item.result?.metrics.final_grade ?? 'N/A';
      const tag = item.result?.feedback.tags[0] ?? 'N/A';
      const exp = item.result
        ? `"${item.result.feedback.explanation.replace(/"/g, '""')}"`
        : 'N/A';
      csv += `${item.id},${ans},${grade},${tag},${exp}\n`;
    });
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', 'grading_results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRunAblation = async () => {
    setIsRunningAblation(true);
    setAblationError(null);
    setAblationResults([]);

    if (!isLive) {
      await new Promise((r) => setTimeout(r, 1000));
      setAblationResults([
        {
          Variant: 'Full Model (Proposed)',
          Accuracy: '0.742',
          'Macro F1': '0.718',
          QWK: '0.701',
          'Δ F1': '—',
          'Δ QWK': '—',
          'Sig.': '',
        },
        {
          Variant: 'FM-S (−Semantic)',
          Accuracy: '0.611',
          'Macro F1': '0.589',
          QWK: '0.562',
          'Δ F1': '-0.129',
          'Δ QWK': '-0.139',
          'Sig.': '***',
        },
        {
          Variant: 'FM-C (−Coverage)',
          Accuracy: '0.698',
          'Macro F1': '0.674',
          QWK: '0.651',
          'Δ F1': '-0.044',
          'Δ QWK': '-0.050',
          'Sig.': '*',
        },
        {
          Variant: 'FM-F (−Formality)',
          Accuracy: '0.751',
          'Macro F1': '0.726',
          QWK: '0.709',
          'Δ F1': '+0.008',
          'Δ QWK': '+0.008',
          'Sig.': 'ns',
        },
        {
          Variant: 'FM-G (−Grammar)',
          Accuracy: '0.729',
          'Macro F1': '0.703',
          QWK: '0.685',
          'Δ F1': '-0.015',
          'Δ QWK': '-0.016',
          'Sig.': 'ns',
        },
        {
          Variant: 'FM-L (−Logic/NLI)',
          Accuracy: '0.684',
          'Macro F1': '0.661',
          QWK: '0.637',
          'Δ F1': '-0.057',
          'Δ QWK': '-0.064',
          'Sig.': '**',
        },
        {
          Variant: 'FM-LLM (−Synthesis)',
          Accuracy: '0.719',
          'Macro F1': '0.695',
          QWK: '0.673',
          'Δ F1': '-0.023',
          'Δ QWK': '-0.028',
          'Sig.': '*',
        },
      ]);
      setAblationLatex(
        `% Ablation Study Results — AutoGradeSystem\n\\begin{table}[t]\n\\centering\n\\caption{Ablation Study Results with Wilcoxon Signed-Rank Tests}\n\\begin{tabular}{lcccccc}\n\\toprule\nModel Variant & Acc & F1 & QWK & $\\Delta$F1 & $\\Delta$QWK & Sig. \\\\\n\\midrule\nFull Model & 0.742 & 0.718 & 0.701 & --- & --- & --- \\\\\nFM-S & 0.611 & 0.589 & 0.562 & -0.129 & -0.139 & $^{***}$ \\\\\nFM-C & 0.698 & 0.674 & 0.651 & -0.044 & -0.050 & $^{*}$ \\\\\nFM-L & 0.684 & 0.661 & 0.637 & -0.057 & -0.064 & $^{**}$ \\\\\n\\bottomrule\n\\end{tabular}\n\\end{table}`
      );
      setIsRunningAblation(false);
      return;
    }

    try {
      const res = await fetch(`${apiUrl}/research/ablation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cache_path: ablationCachePath,
          random_seed: ablationSeed,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAblationResults(data.results_table);
          setAblationLatex(data.latex_snippet);
        } else {
          setAblationError(data.error || 'Ablation experiment failed.');
        }
      } else {
        const e = await res.json().catch(() => ({}));
        setAblationError(e.detail || `Server error (${res.status})`);
      }
    } catch {
      setAblationError('Failed to communicate with research backend endpoint.');
    } finally {
      setIsRunningAblation(false);
    }
  };

  const copyLatex = () => {
    if (!ablationLatex) return;
    navigator.clipboard.writeText(ablationLatex);
    setCopiedLatex(true);
    setTimeout(() => setCopiedLatex(false), 2000);
  };

  // ─── Sidebar Navigation Items ───────────────────────────────────────────────
  const navTabs: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'single', label: 'Single Grader', icon: Wand2 },
    { id: 'batch', label: 'Batch Grader', icon: Layers },
    { id: 'research', label: 'Research Lab', icon: FlaskConical },
    { id: 'settings', label: 'System Settings', icon: Settings },
  ];

  const passRate = Math.round((stats.correctCount / (stats.totalGraded || 1)) * 100);

  const pageTitle =
    activeTab === 'dashboard'
      ? 'Overview'
      : activeTab === 'single'
      ? 'Single Evaluation'
      : activeTab === 'batch'
      ? 'Batch Assessment'
      : activeTab === 'research'
      ? 'Research Lab'
      : 'System Settings';

  return (
    <TooltipProvider>
      <div className="relative isolate min-h-dvh w-full text-foreground flex flex-row font-sans antialiased">
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none glass-backdrop"
        />
        {/* ══════════════════════════════════════════════════════════════════════
            SLIM OBSIDIAN VERTICAL RAIL
        ══════════════════════════════════════════════════════════════════════ */}
        <aside className="w-16 md:w-20 bg-sidebar backdrop-blur-2xl border-r border-border flex flex-col items-center py-5 shrink-0 z-30 select-none">
          {/* Brand Monogram */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="mb-5 size-11 rounded-2xl glass-card flex items-center justify-center text-foreground font-semibold text-sm border-[var(--glass-border-strong)] hover:bg-[var(--glass-surface-hover)] transition-colors"
            aria-label="AutoGrade Home"
          >
            AG
          </button>

          {/* Quick Action '+' */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon-lg"
                onClick={() => setActiveTab('single')}
                className="rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 mb-5 shadow-sm"
                aria-label="New Evaluation"
              >
                <Plus className="size-5" strokeWidth={2.25} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <span className="text-xs font-semibold">New Evaluation</span>
            </TooltipContent>
          </Tooltip>

          <Separator className="w-8 mb-4 bg-border" />

          {/* Nav Icons Stack */}
          <nav className="flex flex-col items-center gap-2.5 flex-1 w-full px-2" aria-label="Primary Navigation">
            {navTabs.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <Tooltip key={id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`size-11 rounded-2xl flex items-center justify-center transition-colors border ${
                        active
                          ? 'bg-[var(--glass-surface-hover)] border-[var(--glass-border-strong)] text-foreground shadow-sm'
                          : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                      }`}
                      aria-label={label}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <span className="text-xs font-semibold">{label}</span>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </nav>

          {/* Bottom Diagnostics & Docs */}
          <div className="mt-auto flex flex-col items-center gap-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className={`size-10 rounded-xl flex items-center justify-center transition-colors ${
                    healthStatus?.status === 'healthy'
                      ? 'status-pass-badge'
                      : 'status-danger-badge'
                  }`}
                  aria-label="Backend Connection Health"
                >
                  <Activity className="size-4" strokeWidth={2.25} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <span className="text-xs font-normal">
                  Backend: {healthStatus?.status ?? 'Connecting'} ({healthStatus?.device ?? 'None'})
                </span>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <a
                  href={`${apiUrl}/docs`}
                  target="_blank"
                  rel="noreferrer"
                  className="size-10 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                  aria-label="Open Swagger API Docs"
                >
                  <ExternalLink className="size-4" strokeWidth={1.75} />
                </a>
              </TooltipTrigger>
              <TooltipContent side="right">
                <span className="text-xs font-normal">Open Swagger API Docs</span>
              </TooltipContent>
            </Tooltip>
          </div>
        </aside>

        {/* ══════════════════════════════════════════════════════════════════════
            MAIN CONTENT AREA
        ══════════════════════════════════════════════════════════════════════ */}
        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          {/* ── Frosted Sticky Top Bar ──────────────────────────────────────── */}
          <header className="sticky top-0 z-20 bg-[var(--glass-elevated)] backdrop-blur-2xl border-b border-border px-6 md:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-sm font-semibold text-foreground">AutoGrade</span>
              <span className="text-sm font-normal text-muted-foreground">/</span>
              <h2 className="text-sm font-semibold text-muted-foreground truncate">{pageTitle}</h2>
            </div>

            <div className="flex items-center gap-3">
              {/* Live / Simulated Glass Segmented Control */}
              <div className="flex items-center glass-subsurface rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setIsLive(false)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                    !isLive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Simulated
                </button>
                <button
                  type="button"
                  onClick={() => setIsLive(true)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                    isLive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Live API
                </button>
              </div>

              {/* Environment Status Badge */}
              <Badge
                variant="outline"
                className={`text-xs px-3 py-1 h-7 font-semibold rounded-full ${
                  isLive
                    ? healthStatus?.status === 'healthy'
                      ? 'status-pass-badge'
                      : 'status-danger-badge'
                    : 'status-neutral-badge'
                }`}
              >
                <Radio className="size-3 shrink-0" strokeWidth={2.25} />
                <span>{isLive ? `Live (${healthStatus?.device ?? 'CPU'})` : 'Simulated'}</span>
              </Badge>

              {/* Quick Sample Trigger */}
              <div className="hidden sm:flex items-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleLoadSample('photosynthesis')}
                  className="rounded-full text-xs font-semibold glass-subsurface hover:bg-[var(--glass-surface-hover)]"
                >
                  Photosynthesis Sample
                </Button>
              </div>
            </div>
          </header>

          {/* ── Main Tab Contents ────────────────────────────────────────────── */}
          <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto pb-12">
            {/* ══════════════════════════════════════════════════════════════════
                TAB: OVERVIEW (Dark Glass Bento Architecture)
            ══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'dashboard' && (
              <div className="flex flex-col gap-6 animate-fade-up">
                {/* ── Top Bento Grid: Hero Card (8 cols) + Chart & Benchmark (4 cols) ── */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                  {/* Left: Hero Glass Bento Card */}
                  <div className="xl:col-span-8 relative rounded-3xl overflow-hidden glass-card hero-glass-surface min-h-[380px] flex flex-col justify-between p-6 md:p-8">

                    {/* Top & Middle Hero Copy */}
                    <div className="relative z-10 max-w-lg flex flex-col gap-3.5">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-subsurface w-fit">
                        <BrainCircuit className="size-3.5 text-[var(--accent-ember)] shrink-0" strokeWidth={2.25} />
                        <span className="text-xs font-semibold text-foreground">
                          Hybrid ASAG Engine
                        </span>
                      </div>

                      <h1 className="text-3xl md:text-4xl font-semibold text-foreground leading-tight">
                        Automated grading for high-precision short answers.
                      </h1>

                      <p className="text-sm font-normal text-muted-foreground leading-relaxed">
                        DeBERTa NLI logical verification, SimCSE semantic similarity, and KeyBERT coverage synthesized into explainable feedback.
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Button
                          onClick={() => setActiveTab('single')}
                          className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold px-6 h-10 text-sm"
                        >
                          <Play className="size-4 shrink-0 fill-current" strokeWidth={2.25} />
                          Start Evaluating
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setActiveTab('research')}
                          className="rounded-full glass-subsurface text-foreground hover:bg-[var(--glass-surface-hover)] font-semibold px-5 h-10 text-sm"
                        >
                          <FlaskConical className="size-4 shrink-0" strokeWidth={2.25} />
                          Research Lab
                        </Button>
                      </div>
                    </div>

                    {/* Bottom Overlaid Frosted Glass KPI Strip */}
                    <div className="relative z-10 mt-6 rounded-2xl bg-[var(--glass-kpi-bar)] backdrop-blur-2xl border border-[var(--glass-border-strong)] px-5 py-4 grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-4 items-center">
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-2xl font-semibold tabular-nums text-foreground leading-none">
                          {stats.totalGraded}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                          <ClipboardCheck className="size-3.5 shrink-0" strokeWidth={1.75} />
                          Evaluated
                        </span>
                        <div className="h-0.5 w-10 rounded-full bg-[var(--criterion-semantic)] mt-1" />
                      </div>

                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-2xl font-semibold tabular-nums text-foreground leading-none">
                          {stats.averageGrade}%
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                          <Gauge className="size-3.5 shrink-0" strokeWidth={1.75} />
                          Average grade
                        </span>
                        <div className="h-0.5 w-10 rounded-full bg-[var(--accent-lime)] mt-1" />
                      </div>

                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-2xl font-semibold tabular-nums text-[var(--status-pass)] leading-none">
                          {passRate}%
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                          <CheckCircle2 className="size-3.5 shrink-0" strokeWidth={1.75} />
                          Pass rate
                        </span>
                        <div className="h-0.5 w-10 rounded-full bg-[var(--status-pass)] mt-1" />
                      </div>

                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-2xl font-semibold tabular-nums text-[var(--status-danger)] leading-none">
                          {stats.incorrectCount}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                          <AlertOctagon className="size-3.5 shrink-0" strokeWidth={1.75} />
                          Capped
                        </span>
                        <div className="h-0.5 w-10 rounded-full bg-[var(--status-danger)] mt-1" />
                      </div>

                      <Button
                        size="icon-lg"
                        onClick={() => setActiveTab('single')}
                        className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 hidden sm:inline-flex"
                        aria-label="Open Single Grader Workspace"
                      >
                        <ChevronRight className="size-4" strokeWidth={2.25} />
                      </Button>
                    </div>
                  </div>

                  {/* Right Column: Trend Chart + SemEval Benchmark */}
                  <div className="xl:col-span-4 flex flex-col gap-5">
                    <Card className="glass-card rounded-3xl p-6 flex-1 justify-between gap-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-foreground inline-flex items-center gap-2">
                          <BarChart3 className="size-4 text-[var(--accent-lime)] shrink-0" strokeWidth={2.25} />
                          Model Accuracy Curve
                        </h3>
                        <Badge variant="outline" className="rounded-full status-neutral-badge text-xs font-semibold">
                          5 Models
                        </Badge>
                      </div>
                      <EvaluationTrendChart sessionAvg={stats.averageGrade} />
                    </Card>

                    <Card className="glass-card rounded-3xl p-6">
                      <div className="grid grid-cols-[minmax(0,1fr)_124px] items-center gap-4">
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                            <Award className="size-3.5 text-[var(--accent-ember)] shrink-0" strokeWidth={2.25} />
                            SemEval Benchmark
                          </span>
                          <span className="text-3xl font-semibold tabular-nums text-[var(--accent-lime)] leading-none">
                            0.742
                          </span>
                          <span className="text-xs font-normal text-muted-foreground">
                            Macro F1 0.718
                          </span>
                          <span className="text-xs font-normal text-muted-foreground">
                            4-bit NF4 synthesis
                          </span>
                        </div>
                        <div className="overflow-hidden rounded-2xl border border-[var(--glass-border)] aspect-[4/3] glass-subsurface">
                          <img
                            src="/images/synthesis-core.png"
                            alt="Faceted clear and frosted white crystal polyhedron on a pale pearlescent pedestal"
                            className="size-full object-cover"
                          />
                        </div>
                      </div>
                    </Card>
                  </div>
                </div>

                {/* ── Bottom Full-Width Glass Bento: Pipeline Architecture ────── */}
                <Card className="glass-card rounded-3xl p-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-foreground inline-flex items-center gap-2">
                        <Waypoints className="size-4 text-[var(--accent-lime)] shrink-0" strokeWidth={2.25} />
                        Pipeline Architecture
                      </h3>
                      <p className="text-xs font-normal text-muted-foreground mt-0.5">
                        Five lightweight NLP evaluators paired with Qwen2.5 diagnostic synthesis
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('research')}
                      className="rounded-full glass-subsurface hover:bg-[var(--glass-surface-hover)] text-xs font-semibold"
                    >
                      Open Research Lab
                      <ChevronRight className="size-3.5 ml-1" strokeWidth={2.25} />
                    </Button>
                  </div>

                  {/* Column labels */}
                  <div className="hidden md:grid grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] gap-4 px-4 text-xs font-semibold text-muted-foreground">
                    <span>Model stage</span>
                    <span>Role</span>
                    <span>Latency</span>
                    <span className="text-right pr-2">Trend</span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {PIPELINE_STAGES.map((stage) => {
                      const StageIcon = stage.icon;
                      return (
                        <div
                          key={stage.step}
                          className="glass-subsurface hover:bg-[var(--glass-surface-hover)] transition-colors rounded-2xl px-4 py-3 grid grid-cols-1 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] gap-3 md:gap-4 items-center"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={`size-12 rounded-2xl flex items-center justify-center shrink-0 ${stage.stageClass}`}
                            >
                              <StageIcon className="size-5" strokeWidth={2} />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                                  {stage.step}
                                </span>
                                <span className="text-sm font-semibold text-foreground truncate">
                                  {stage.name}
                                </span>
                              </div>
                              <span className="text-xs font-mono font-normal text-muted-foreground truncate">
                                {stage.model}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center">
                            <Badge
                              variant="outline"
                              className="rounded-full text-xs font-semibold status-neutral-badge"
                            >
                              {stage.badge}
                            </Badge>
                          </div>

                          <span className="text-xs font-semibold tabular-nums text-foreground">
                            {stage.latency}
                          </span>

                          <div className="flex items-center justify-end">
                            <MiniSparkline
                              points={stage.sparkline}
                              tone={stage.tone}
                              label={`${stage.name} benchmark trend`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB: SINGLE GRADER (Workspace & Floating Capsule Dock)
            ══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'single' && (
              <div className="flex flex-col gap-6 animate-fade-up">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold text-foreground inline-flex items-center gap-2">
                      <Wand2 className="size-5 text-[var(--accent-ember)] shrink-0" strokeWidth={2.25} />
                      Grader Workspace
                    </h1>
                    <p className="text-xs font-normal text-muted-foreground mt-0.5">
                      Enter the target question and student response to run five-criterion evaluation.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-normal text-muted-foreground mr-1 hidden sm:inline">
                      Benchmarks
                    </span>
                    <Button
                      variant={activeBenchmark === 'photosynthesis' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleLoadSample('photosynthesis')}
                      className={`rounded-full text-xs font-semibold ${
                        activeBenchmark === 'photosynthesis'
                          ? 'bg-primary text-primary-foreground'
                          : 'glass-subsurface hover:bg-[var(--glass-surface-hover)]'
                      }`}
                    >
                      <Leaf className="size-3.5 mr-1.5" strokeWidth={2.25} />
                      Photosynthesis
                    </Button>
                    <Button
                      variant={activeBenchmark === 'watercycle' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleLoadSample('watercycle')}
                      className={`rounded-full text-xs font-semibold ${
                        activeBenchmark === 'watercycle'
                          ? 'bg-primary text-primary-foreground'
                          : 'glass-subsurface hover:bg-[var(--glass-surface-hover)]'
                      }`}
                    >
                      <Droplets className="size-3.5 mr-1.5" strokeWidth={2.25} />
                      Water Cycle
                    </Button>
                    <Button
                      variant={activeBenchmark === 'contradiction' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleLoadSample('contradiction')}
                      className={`rounded-full text-xs font-semibold ${
                        activeBenchmark === 'contradiction'
                          ? 'bg-primary text-primary-foreground'
                          : 'status-danger-badge hover:opacity-90'
                      }`}
                    >
                      <AlertTriangle className="size-3.5 mr-1.5" strokeWidth={2.25} />
                      Contradiction Test
                    </Button>
                    <Button
                      variant={activeBenchmark === 'informal' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleLoadSample('informal')}
                      className={`rounded-full text-xs font-semibold ${
                        activeBenchmark === 'informal'
                          ? 'bg-primary text-primary-foreground'
                          : 'status-warn-badge hover:opacity-90'
                      }`}
                    >
                      <PenLine className="size-3.5 mr-1.5" strokeWidth={2.25} />
                      Slang Test
                    </Button>
                  </div>
                </div>

                {/* Two-Column Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Input Form Card */}
                  <div className="lg:col-span-7 flex flex-col gap-5">
                    <Card className="glass-card rounded-3xl">
                      <CardHeader className="pb-4 border-b border-border">
                        <CardTitle className="text-sm font-semibold text-foreground inline-flex items-center gap-2">
                          <FileCheck2 className="size-4 text-[var(--criterion-semantic)] shrink-0" strokeWidth={2.25} />
                          Input Prompt and Student Response
                        </CardTitle>
                        <CardDescription className="text-xs font-normal text-muted-foreground">
                          Provide reference benchmarks to grade student submissions against.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="p-5 flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <Label htmlFor="single-context" className="text-xs font-semibold text-foreground">
                              Background Context{' '}
                              <span className="text-muted-foreground font-normal">(Optional)</span>
                            </Label>
                            {singleContext && (
                              <button
                                type="button"
                                onClick={() => setSingleContext('')}
                                className="text-xs font-normal text-muted-foreground hover:text-[var(--status-danger)] transition-colors"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <Textarea
                            id="single-context"
                            name="singleContext"
                            rows={2}
                            value={singleContext}
                            onChange={(e) => setSingleContext(e.target.value)}
                            placeholder="Optional textbook passage, chapter context, or background…"
                            className="rounded-xl glass-subsurface text-xs font-normal resize-none"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="single-question" className="text-xs font-semibold text-foreground">
                            Target Question{' '}
                            <span className="text-[var(--status-danger)] font-semibold">*</span>
                          </Label>
                          <Textarea
                            id="single-question"
                            name="singleQuestion"
                            rows={2}
                            value={singleQuestion}
                            onChange={(e) => setSingleQuestion(e.target.value)}
                            placeholder="e.g. Explain photosynthesis and its primary biological importance…"
                            className="rounded-xl glass-subsurface text-xs font-normal resize-none"
                            required
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <Label htmlFor="single-reference" className="text-xs font-semibold text-foreground">
                              Golden Reference Answer{' '}
                              <span className="text-[var(--status-danger)] font-semibold">*</span>
                            </Label>
                            <span className="text-xs font-normal text-muted-foreground tabular-nums">
                              {singleReference.trim().split(/\s+/).filter(Boolean).length} words
                            </span>
                          </div>
                          <Textarea
                            id="single-reference"
                            name="singleReference"
                            rows={3}
                            value={singleReference}
                            onChange={(e) => setSingleReference(e.target.value)}
                            placeholder="Ideal instructor model answer…"
                            className="rounded-xl glass-subsurface text-xs font-normal resize-none"
                            required
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Label htmlFor="single-student" className="text-xs font-semibold text-foreground">
                                Student Submission{' '}
                                <span className="text-[var(--status-danger)] font-semibold">*</span>
                              </Label>
                              <kbd className="text-[11px] font-mono font-normal text-muted-foreground glass-subsurface px-1.5 py-0.5 rounded">
                                Ctrl ↵
                              </kbd>
                            </div>
                            <span className="text-xs font-normal text-muted-foreground tabular-nums">
                              {singleStudent.trim().split(/\s+/).filter(Boolean).length} words ({singleStudent.length} chars)
                            </span>
                          </div>
                          <Textarea
                            id="single-student"
                            name="singleStudent"
                            rows={4}
                            value={singleStudent}
                            onChange={(e) => setSingleStudent(e.target.value)}
                            onKeyDown={(e) => {
                              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                e.preventDefault();
                                handleGradeSingle();
                              }
                            }}
                            placeholder="Student answer to grade… (Press Ctrl+Enter to evaluate)"
                            className="rounded-xl glass-subsurface text-xs font-normal resize-none"
                            required
                          />
                        </div>

                        {singleError && (
                          <Alert variant="destructive" className="rounded-xl status-danger-badge">
                            <XCircle className="size-4" strokeWidth={2.25} />
                            <AlertTitle className="text-xs font-semibold">Evaluation Error</AlertTitle>
                            <AlertDescription className="text-xs font-normal">
                              {singleError}
                            </AlertDescription>
                          </Alert>
                        )}
                      </CardContent>
                    </Card>

                    {/* ── Floating Dark-Glass Capsule Dock (Zero-overlap under editor) ── */}
                    <div className="mx-auto w-fit max-w-full">
                      <div className="glass-dock rounded-full px-3.5 py-2 flex flex-wrap items-center justify-center gap-2.5">
                        <div className="flex items-center gap-1 glass-subsurface p-1 rounded-full">
                          {['balanced', 'content_focused', 'logic_heavy', 'quick_check'].map((pKey) => {
                            const active = activePreset === pKey;
                            const label =
                              pKey === 'balanced'
                                ? 'Balanced'
                                : pKey === 'content_focused'
                                ? 'Content'
                                : pKey === 'logic_heavy'
                                ? 'Logic'
                                : 'Quick';
                            return (
                              <button
                                key={pKey}
                                type="button"
                                onClick={() => handlePresetChange(pKey)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                                  active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>

                        <Separator orientation="vertical" className="h-6 bg-border hidden sm:block" />

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={handleClearWorkspace}
                              className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                              aria-label="Reset workspace inputs"
                            >
                              <RotateCcw className="size-3.5" strokeWidth={1.75} />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <span className="text-xs font-normal">Clear workspace inputs</span>
                          </TooltipContent>
                        </Tooltip>

                        <Button
                          onClick={() => handleGradeSingle()}
                          disabled={isGradingSingle}
                          className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs px-5 py-2 h-9"
                        >
                          {isGradingSingle ? (
                            <>
                              <Spinner className="size-3.5 mr-1.5" />
                              Evaluating…
                            </>
                          ) : (
                            <>
                              <Play className="size-3.5 mr-1.5 fill-current" strokeWidth={2.25} />
                              <span>Run Evaluator</span>
                              <kbd className="ml-2 px-1.5 py-0.5 rounded bg-primary-foreground/15 text-[11px] font-mono font-normal">
                                Ctrl ↵
                              </kbd>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Right: Results Canvas */}
                  <div className="lg:col-span-5 flex flex-col gap-3.5">
                    {singleResult ? (
                      <div className="flex flex-col gap-3.5 animate-fade-up">
                        {/* Score Hero Card */}
                        <Card className="glass-card rounded-3xl p-5">
                          <div className="flex items-center gap-5">
                            <ScoreGauge score={singleResult.metrics.final_grade} size={88} />
                            <div className="flex flex-col gap-2 flex-1 min-w-0">
                              <Badge
                                className={`rounded-full text-xs font-semibold w-fit ${
                                  getScoreBadgeVariant(singleResult.metrics.final_grade).className
                                }`}
                              >
                                {getScoreBadgeVariant(singleResult.metrics.final_grade).label}
                              </Badge>
                              <p className="text-xs font-normal text-muted-foreground leading-relaxed">
                                Weighted composite across 5 NLP criteria.
                              </p>
                              <div className="flex flex-wrap gap-1.5 mt-1">
                                {singleResult.feedback.tags.map((tag, i) => (
                                  <Badge
                                    key={i}
                                    variant="outline"
                                    className={`rounded-full text-[11px] font-semibold flex items-center gap-1 ${getTagBadgeStyle(
                                      tag
                                    )}`}
                                  >
                                    {getTagIcon(tag)}
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </Card>

                        {/* Criterion Breakdown */}
                        <Card className="glass-card rounded-3xl p-4 flex flex-col gap-2.5">
                          <h3 className="text-xs font-semibold text-foreground inline-flex items-center gap-2">
                            <ListChecks className="size-4 text-[var(--accent-lime)] shrink-0" strokeWidth={2.25} />
                            Criterion Breakdown
                          </h3>
                          <FeatureBar
                            label="Semantic Similarity"
                            value={singleResult.metrics.semantic_score}
                            colorVar="var(--criterion-semantic)"
                            weightPct={Math.round(weights.semantic * 100)}
                            icon={<GitCompareArrows className="size-3.5" strokeWidth={1.75} />}
                          />
                          <FeatureBar
                            label="Keyword Coverage"
                            value={singleResult.metrics.coverage_score}
                            colorVar="var(--criterion-coverage)"
                            weightPct={Math.round(weights.coverage * 100)}
                            icon={<KeyRound className="size-3.5" strokeWidth={1.75} />}
                          />
                          <FeatureBar
                            label="Academic Formality"
                            value={singleResult.metrics.formality_score}
                            colorVar="var(--criterion-formality)"
                            weightPct={Math.round(weights.formality * 100)}
                            icon={<GraduationCap className="size-3.5" strokeWidth={1.75} />}
                          />
                          <FeatureBar
                            label="Grammar & Fluency"
                            value={singleResult.metrics.grammar_score}
                            colorVar="var(--criterion-grammar)"
                            weightPct={Math.round(weights.grammar * 100)}
                            icon={<SpellCheck2 className="size-3.5" strokeWidth={1.75} />}
                          />
                          <FeatureBar
                            label="Logical Coherence (NLI)"
                            value={singleResult.metrics.logic_score}
                            colorVar="var(--criterion-logic)"
                            weightPct={Math.round(weights.logic * 100)}
                            icon={<Puzzle className="size-3.5" strokeWidth={1.75} />}
                            warningBadge={
                              singleResult.metrics.logic_details &&
                              Math.max(
                                singleResult.metrics.logic_details.contradiction || 0,
                                singleResult.metrics.logic_details.backward_contradiction || 0
                              ) > 0.6
                                ? 'Penalty (-40% Cap)'
                                : undefined
                            }
                          />
                        </Card>

                        {/* AI Diagnostic Feedback */}
                        <Card className="glass-card rounded-3xl p-4 flex flex-col gap-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <MessageSquareText
                                className="size-4 text-[var(--accent-ember)]"
                                strokeWidth={2.25}
                              />
                              <h3 className="text-xs font-semibold text-foreground">
                                AI Diagnostic Feedback
                              </h3>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={handleCopyFeedback}
                              className="h-7 px-2.5 text-xs font-normal text-muted-foreground hover:text-foreground rounded-full"
                            >
                              {copiedFeedback ? (
                                <>
                                  <Check
                                    className="size-3 text-[var(--status-pass)] mr-1"
                                    strokeWidth={2.25}
                                  />
                                  <span className="text-[var(--status-pass)] font-semibold">
                                    Copied
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="size-3 mr-1" strokeWidth={1.75} />
                                  Copy
                                </>
                              )}
                            </Button>
                          </div>

                          <div className="flex flex-col gap-1">
                            <span className="text-xs font-semibold text-muted-foreground">
                              Explanation
                            </span>
                            <p className="text-xs font-normal text-foreground leading-relaxed">
                              {singleResult.feedback.explanation}
                            </p>
                          </div>

                          <Separator className="bg-border" />

                          <div className="flex flex-col gap-1">
                            <span className="text-xs font-semibold text-muted-foreground">
                              Recommendation
                            </span>
                            <p className="text-xs font-normal text-foreground leading-relaxed">
                              {singleResult.feedback.suggestion}
                            </p>
                          </div>
                        </Card>

                        {/* Missing Keywords */}
                        {singleResult.metrics.missing_keywords?.length > 0 && (
                          <Card className="rounded-3xl status-danger-badge p-5 flex flex-col gap-2.5">
                            <span className="text-xs font-semibold inline-flex items-center gap-1.5">
                              <ScanSearch className="size-3.5 shrink-0" strokeWidth={2.25} />
                              Missing Vocabulary
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {singleResult.metrics.missing_keywords.map((kw, i) => (
                                <Badge
                                  key={i}
                                  variant="outline"
                                  className="rounded-full text-xs font-semibold status-danger-badge"
                                >
                                  {kw}
                                </Badge>
                              ))}
                            </div>
                          </Card>
                        )}
                      </div>
                    ) : (
                      <Card className="glass-card rounded-3xl p-8">
                        <Empty>
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <Wand2 className="size-6 text-muted-foreground" strokeWidth={1.75} />
                            </EmptyMedia>
                            <EmptyTitle className="text-sm font-semibold text-foreground">
                              Ready for Evaluation
                            </EmptyTitle>
                            <EmptyDescription className="text-xs font-normal text-muted-foreground">
                              Review the prompt on the left and click Run Evaluator in the floating dock below to inspect model scores.
                            </EmptyDescription>
                          </EmptyHeader>
                        </Empty>
                      </Card>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB: BATCH GRADER
            ══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'batch' && (
              <div className="flex flex-col gap-6 animate-fade-up">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold text-foreground inline-flex items-center gap-2">
                      <Users className="size-5 text-[var(--criterion-semantic)] shrink-0" strokeWidth={2.25} />
                      Batch Student Assessment
                    </h1>
                    <p className="text-xs font-normal text-muted-foreground mt-0.5">
                      Process multiple student responses simultaneously with uniform rubrics.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleLoadSample('photosynthesis')}
                      className="rounded-full text-xs font-semibold glass-subsurface hover:bg-[var(--glass-surface-hover)]"
                    >
                      Load Sample Data
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExportCSV}
                      disabled={!batchItems.length}
                      className="rounded-full text-xs font-semibold glass-subsurface hover:bg-[var(--glass-surface-hover)]"
                    >
                      <Download className="size-3.5 mr-1.5" strokeWidth={2.25} />
                      Export CSV
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Batch Config */}
                  <div className="lg:col-span-5 flex flex-col gap-4">
                    <Card className="glass-card rounded-3xl p-5 flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="batch-question" className="text-xs font-semibold text-foreground">Question Title</Label>
                        <Input
                          id="batch-question"
                          name="batchQuestion"
                          value={batchQuestion}
                          onChange={(e) => setBatchQuestion(e.target.value)}
                          className="rounded-xl glass-subsurface text-xs font-normal"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="batch-reference" className="text-xs font-semibold text-foreground">
                          Reference Answer
                        </Label>
                        <Textarea
                          id="batch-reference"
                          name="batchReference"
                          rows={2}
                          value={batchReference}
                          onChange={(e) => setBatchReference(e.target.value)}
                          className="rounded-xl glass-subsurface text-xs font-normal resize-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex justify-between items-center">
                          <Label htmlFor="batch-responses" className="text-xs font-semibold text-foreground">
                            Student Responses
                          </Label>
                          <span className="text-xs font-normal text-muted-foreground">
                            One per line (Name: answer)
                          </span>
                        </div>
                        <Textarea
                          id="batch-responses"
                          name="batchResponses"
                          rows={8}
                          value={batchRawInput}
                          onChange={(e) => setBatchRawInput(e.target.value)}
                          className="rounded-xl glass-subsurface text-xs font-mono font-normal resize-none"
                        />
                      </div>

                      <Button
                        onClick={handleGradeBatch}
                        disabled={isGradingBatch || !batchRawInput.trim()}
                        className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs py-2.5 h-10"
                      >
                        {isGradingBatch ? (
                          <>
                            <Spinner className="size-3.5 mr-2" />
                            Evaluating Batch…
                          </>
                        ) : (
                          <>
                            <Play className="size-3.5 mr-2 fill-current" strokeWidth={2.25} />
                            Evaluate All Responses
                          </>
                        )}
                      </Button>
                    </Card>
                  </div>

                  {/* Right: Data Table & Inspection */}
                  <div className="lg:col-span-7 flex flex-col gap-5">
                    {batchItems.length > 0 ? (
                      (() => {
                        const countAll = batchItems.length;
                        const countCorrect = batchItems.filter((i) =>
                          i.result?.feedback.tags.includes('Correct')
                        ).length;
                        const countPartial = batchItems.filter((i) =>
                          i.result?.feedback.tags.includes('Partially Correct')
                        ).length;
                        const countIncorrect = batchItems.filter(
                          (i) =>
                            i.result &&
                            !i.result.feedback.tags.includes('Correct') &&
                            !i.result.feedback.tags.includes('Partially Correct')
                        ).length;

                        const filteredBatchItems = batchItems.filter((item) => {
                          if (batchSearch.trim()) {
                            const q = batchSearch.toLowerCase();
                            const matchId = item.id.toLowerCase().includes(q);
                            const matchText = item.student.toLowerCase().includes(q);
                            if (!matchId && !matchText) return false;
                          }
                          if (batchFilter === 'all') return true;
                          if (!item.result) return true;
                          const tags = item.result.feedback.tags;
                          if (batchFilter === 'correct') return tags.includes('Correct');
                          if (batchFilter === 'partial') return tags.includes('Partially Correct');
                          if (batchFilter === 'incorrect') {
                            return !tags.includes('Correct') && !tags.includes('Partially Correct');
                          }
                          return true;
                        });

                        return (
                          <div className="flex flex-col gap-4">
                            {/* Search & Filter Toolbar */}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-1 glass-subsurface p-1 rounded-full">
                                {[
                                  { key: 'all' as const, label: 'All', count: countAll },
                                  { key: 'correct' as const, label: 'Correct', count: countCorrect },
                                  { key: 'partial' as const, label: 'Partial', count: countPartial },
                                  { key: 'incorrect' as const, label: 'Capped', count: countIncorrect },
                                ].map((f) => {
                                  const active = batchFilter === f.key;
                                  return (
                                    <button
                                      key={f.key}
                                      type="button"
                                      onClick={() => setBatchFilter(f.key)}
                                      className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                        active
                                          ? 'bg-primary text-primary-foreground'
                                          : 'text-muted-foreground hover:text-foreground'
                                      }`}
                                    >
                                      <span>{f.label}</span>
                                      <span className="text-[11px] font-normal opacity-80 tabular-nums">
                                        {f.count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="relative w-full sm:w-52">
                                <Search
                                  className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                  strokeWidth={1.75}
                                />
                                <Input
                                  id="batch-search"
                                  name="batchSearch"
                                  aria-label="Search submissions"
                                  placeholder="Search submissions…"
                                  value={batchSearch}
                                  onChange={(e) => setBatchSearch(e.target.value)}
                                  className="h-8 pl-8 pr-3 text-xs rounded-full glass-subsurface font-normal"
                                />
                              </div>
                            </div>

                            <Card className="glass-card rounded-3xl overflow-hidden py-0">
                              <Table>
                                <TableHeader className="bg-[var(--surface-recessed)]">
                                  <TableRow className="border-border hover:bg-transparent">
                                    <TableHead className="text-xs font-semibold text-muted-foreground">
                                      Student
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold text-muted-foreground">
                                      Response preview
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold text-muted-foreground text-right">
                                      Grade
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold text-muted-foreground">
                                      Status tag
                                    </TableHead>
                                    <TableHead className="w-10" />
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {filteredBatchItems.map((item) => {
                                    const grade = item.result?.metrics.final_grade;
                                    const tag = item.result?.feedback.tags[0] || '';
                                    const isSelected = selectedBatchItem?.id === item.id;
                                    return (
                                      <TableRow
                                        key={item.id}
                                        onClick={() => item.result && setSelectedBatchItem(item)}
                                        className={`border-border cursor-pointer transition-colors ${
                                          isSelected
                                            ? 'bg-[var(--glass-surface-hover)]'
                                            : 'hover:bg-[var(--surface-recessed)]'
                                        }`}
                                      >
                                        <TableCell className="text-xs font-semibold text-foreground">
                                          {item.id}
                                        </TableCell>
                                        <TableCell className="text-xs font-normal text-muted-foreground max-w-[200px] truncate">
                                          {item.student}
                                        </TableCell>
                                        <TableCell className="text-xs font-semibold tabular-nums text-right text-foreground">
                                          {item.status === 'grading' ? (
                                            <Spinner className="size-3 inline" />
                                          ) : item.status === 'success' && grade !== undefined ? (
                                            `${Math.round(grade)}%`
                                          ) : (
                                            <span className="text-[var(--status-danger)] font-semibold">
                                              Err
                                            </span>
                                          )}
                                        </TableCell>
                                        <TableCell>
                                          {item.status === 'success' && tag && (
                                            <Badge
                                              variant="outline"
                                              className={`rounded-full text-[11px] font-semibold ${getTagBadgeStyle(
                                                tag
                                              )}`}
                                            >
                                              {tag}
                                            </Badge>
                                          )}
                                        </TableCell>
                                        <TableCell>
                                          <ChevronRight
                                            className={`size-4 ${
                                              isSelected ? 'text-foreground' : 'text-muted-foreground'
                                            }`}
                                            strokeWidth={1.75}
                                          />
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </Card>

                            {/* Selected Student Detail Card */}
                            {selectedBatchItem?.result && (
                              <Card className="glass-card rounded-3xl p-5 flex flex-col gap-4 animate-fade-up">
                                <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-2">
                                  <div className="flex items-center gap-2">
                                    <ScanSearch className="size-4 text-[var(--accent-lime)] shrink-0" strokeWidth={2.25} />
                                    <span className="text-sm font-semibold text-foreground">
                                      Inspection: {selectedBatchItem.id}
                                    </span>
                                    <Badge
                                      className={`rounded-full text-xs font-semibold tabular-nums ${
                                        getScoreBadgeVariant(
                                          selectedBatchItem.result.metrics.final_grade
                                        ).className
                                      }`}
                                    >
                                      {Math.round(selectedBatchItem.result.metrics.final_grade)}%
                                    </Badge>
                                  </div>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleInspectBatchInWorkspace(selectedBatchItem)}
                                    className="rounded-full text-xs font-semibold h-7 px-3 glass-subsurface hover:bg-[var(--glass-surface-hover)]"
                                  >
                                    Open in Workspace
                                    <ArrowRight className="size-3 ml-1" strokeWidth={2.25} />
                                  </Button>
                                </div>

                                {/* 5-Criteria Mini Breakdown */}
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                  {[
                                    {
                                      name: 'Semantic',
                                      val: selectedBatchItem.result.metrics.semantic_score,
                                      colorVar: 'var(--criterion-semantic)',
                                      icon: GitCompareArrows,
                                    },
                                    {
                                      name: 'Coverage',
                                      val: selectedBatchItem.result.metrics.coverage_score,
                                      colorVar: 'var(--criterion-coverage)',
                                      icon: KeyRound,
                                    },
                                    {
                                      name: 'Formality',
                                      val: selectedBatchItem.result.metrics.formality_score,
                                      colorVar: 'var(--criterion-formality)',
                                      icon: GraduationCap,
                                    },
                                    {
                                      name: 'Grammar',
                                      val: selectedBatchItem.result.metrics.grammar_score,
                                      colorVar: 'var(--criterion-grammar)',
                                      icon: SpellCheck2,
                                    },
                                    {
                                      name: 'Logic',
                                      val: selectedBatchItem.result.metrics.logic_score,
                                      colorVar: 'var(--criterion-logic)',
                                      icon: Puzzle,
                                    },
                                  ].map((c) => {
                                    const ratio = Math.min(1, Math.max(0, c.val));
                                    const CritIcon = c.icon;
                                    return (
                                      <div
                                        key={c.name}
                                        className="p-2.5 rounded-xl glass-subsurface flex flex-col gap-1.5"
                                      >
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                                          <CritIcon
                                            className="size-3.5 shrink-0"
                                            style={{ color: c.colorVar }}
                                            strokeWidth={2}
                                          />
                                          {c.name}
                                        </span>
                                        <span className="text-xs font-semibold tabular-nums text-foreground">
                                          {Math.round(ratio * 100)}%
                                        </span>
                                        <div className="h-1 w-full rounded-full bg-[var(--glass-track)] overflow-hidden">
                                          <div
                                            className="h-full w-full rounded-full origin-left"
                                            style={{
                                              transform: `scaleX(${ratio})`,
                                              backgroundColor: c.colorVar,
                                            }}
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-normal">
                                  <div className="flex flex-col gap-1">
                                    <span className="font-semibold text-foreground">Explanation</span>
                                    <p className="text-muted-foreground leading-relaxed">
                                      {selectedBatchItem.result.feedback.explanation}
                                    </p>
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="font-semibold text-foreground">
                                      Recommendation
                                    </span>
                                    <p className="text-muted-foreground leading-relaxed">
                                      {selectedBatchItem.result.feedback.suggestion}
                                    </p>
                                  </div>
                                </div>
                              </Card>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <Card className="glass-card rounded-3xl p-8">
                        <Empty>
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <FileSpreadsheet
                                className="size-6 text-muted-foreground"
                                strokeWidth={1.75}
                              />
                            </EmptyMedia>
                            <EmptyTitle className="text-sm font-semibold text-foreground">
                              No Batch Data
                            </EmptyTitle>
                            <EmptyDescription className="text-xs font-normal text-muted-foreground">
                              Click Load Sample Data or type student answers on the left to execute multi-response evaluations.
                            </EmptyDescription>
                          </EmptyHeader>
                        </Empty>
                      </Card>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB: RESEARCH LAB (Ablation & Models)
            ══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'research' && (
              <div className="flex flex-col gap-6 animate-fade-up">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
                      <FlaskConical
                        className="size-5 text-[var(--accent-lime)]"
                        strokeWidth={2.25}
                      />
                      Research Lab and Ablation Benchmark
                    </h1>
                    <p className="text-xs font-normal text-muted-foreground mt-0.5">
                      Verify component contributions via Wilcoxon signed-rank tests and export LaTeX tables.
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="rounded-full text-xs px-3 py-1 font-semibold status-neutral-badge"
                  >
                    {isLive ? 'Live Research API' : 'Simulated Research Mode'}
                  </Badge>
                </div>

                {/* Active Architecture Summary */}
                <Card className="glass-card rounded-3xl p-5">
                  <h3 className="text-xs font-semibold text-foreground mb-3 inline-flex items-center gap-2">
                    <Waypoints className="size-4 text-[var(--accent-lime)] shrink-0" strokeWidth={2.25} />
                    Active Grader Backbones
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
                    {[
                      {
                        name: 'Semantic',
                        icon: GitCompareArrows,
                        colorVar: 'var(--criterion-semantic)',
                        val:
                          researchConfig?.semantic_model?.split('/').pop() ||
                          'sup-simcse-roberta-large',
                      },
                      {
                        name: 'Keyword',
                        icon: KeyRound,
                        colorVar: 'var(--criterion-coverage)',
                        val: researchConfig?.keybert_model || 'all-MiniLM-L6-v2',
                      },
                      {
                        name: 'Formality',
                        icon: GraduationCap,
                        colorVar: 'var(--criterion-formality)',
                        val:
                          researchConfig?.formality_model?.split('/').pop() ||
                          'roberta-base-formality',
                      },
                      {
                        name: 'Grammar',
                        icon: SpellCheck2,
                        colorVar: 'var(--criterion-grammar)',
                        val:
                          researchConfig?.grammar_model?.split('/').pop() || 'roberta-base-CoLA',
                      },
                      {
                        name: 'Logic NLI',
                        icon: Puzzle,
                        colorVar: 'var(--criterion-logic)',
                        val:
                          researchConfig?.logic_model?.split('/').pop() || 'nli-deberta-v3-base',
                      },
                      {
                        name: 'LLM Synth',
                        icon: MessageSquareText,
                        colorVar: 'var(--accent-ember)',
                        val:
                          researchConfig?.reasoning_model?.split('/').pop() ||
                          'Qwen2.5-3B-Instruct',
                      },
                    ].map((m) => {
                      const ModelIcon = m.icon;
                      return (
                        <div key={m.name} className="p-3 rounded-xl glass-subsurface flex flex-col gap-1">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                            <ModelIcon
                              className="size-3.5 shrink-0"
                              style={{ color: m.colorVar }}
                              strokeWidth={2}
                            />
                            {m.name}
                          </span>
                          <span className="text-[11px] font-semibold text-foreground truncate font-mono">
                            {m.val}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {/* Ablation Runner Controls & Results Table */}
                <Card className="glass-card rounded-3xl p-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-end gap-4">
                    <div className="flex-1 min-w-[200px] flex flex-col gap-1.5">
                      <Label htmlFor="ablation-cache" className="text-xs font-semibold text-foreground">
                        Feature Cache Path
                      </Label>
                      <Input
                        id="ablation-cache"
                        name="ablationCachePath"
                        value={ablationCachePath}
                        onChange={(e) => setAblationCachePath(e.target.value)}
                        placeholder="./cache/features.pkl"
                        className="rounded-xl glass-subsurface text-xs font-mono font-normal"
                      />
                    </div>
                    <div className="w-28 flex flex-col gap-1.5">
                      <Label htmlFor="ablation-seed" className="text-xs font-semibold text-foreground">Seed</Label>
                      <Input
                        id="ablation-seed"
                        name="ablationSeed"
                        type="number"
                        value={ablationSeed}
                        onChange={(e) => setAblationSeed(parseInt(e.target.value) || 42)}
                        className="rounded-xl glass-subsurface text-xs font-mono font-normal"
                      />
                    </div>
                    <Button
                      onClick={handleRunAblation}
                      disabled={isRunningAblation}
                      className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs px-6 h-10"
                    >
                      {isRunningAblation ? (
                        <>
                          <Spinner className="size-3.5 mr-2" />
                          Running Ablation…
                        </>
                      ) : (
                        <>
                          <Sigma className="size-3.5 mr-2" strokeWidth={2.25} />
                          Run Ablation Study
                        </>
                      )}
                    </Button>
                  </div>

                  {ablationError && (
                    <Alert variant="destructive" className="rounded-xl status-danger-badge">
                      <XCircle className="size-4" strokeWidth={2.25} />
                      <AlertTitle className="text-xs font-semibold">Error</AlertTitle>
                      <AlertDescription className="text-xs font-normal">
                        {ablationError}
                      </AlertDescription>
                    </Alert>
                  )}

                  {ablationResults.length > 0 && (
                    <div className="rounded-2xl border border-border overflow-hidden animate-fade-up">
                      <Table>
                        <TableHeader className="bg-[var(--surface-recessed)]">
                          <TableRow className="border-border hover:bg-transparent">
                            <TableHead className="text-xs font-semibold text-muted-foreground">
                              Variant
                            </TableHead>
                            <TableHead className="text-xs font-semibold text-muted-foreground">
                              Accuracy
                            </TableHead>
                            <TableHead className="text-xs font-semibold text-muted-foreground">
                              Macro F1
                            </TableHead>
                            <TableHead className="text-xs font-semibold text-muted-foreground">
                              QWK
                            </TableHead>
                            <TableHead className="text-xs font-semibold text-muted-foreground">
                              Δ F1
                            </TableHead>
                            <TableHead className="text-xs font-semibold text-muted-foreground">
                              Δ QWK
                            </TableHead>
                            <TableHead className="text-xs font-semibold text-muted-foreground">
                              Sig.
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ablationResults.map((row, i) => {
                            const isFull = row.Variant.includes('Full Model');
                            return (
                              <TableRow
                                key={i}
                                className={`border-border ${
                                  isFull
                                    ? 'bg-[var(--glass-surface-hover)] font-semibold'
                                    : 'hover:bg-[var(--surface-recessed)]'
                                }`}
                              >
                                <TableCell className="text-xs font-semibold text-foreground">
                                  {row.Variant}
                                </TableCell>
                                <TableCell className="text-xs font-mono font-normal text-foreground tabular-nums">
                                  {row.Accuracy}
                                </TableCell>
                                <TableCell className="text-xs font-mono font-normal text-foreground tabular-nums">
                                  {row['Macro F1']}
                                </TableCell>
                                <TableCell className="text-xs font-mono font-normal text-foreground tabular-nums">
                                  {row.QWK}
                                </TableCell>
                                <TableCell className="text-xs font-mono font-semibold text-[var(--status-danger)] tabular-nums">
                                  {row['Δ F1']}
                                </TableCell>
                                <TableCell className="text-xs font-mono font-semibold text-[var(--status-danger)] tabular-nums">
                                  {row['Δ QWK']}
                                </TableCell>
                                <TableCell>
                                  {row['Sig.'] && (
                                    <Badge
                                      variant="outline"
                                      className="rounded-full text-[11px] font-semibold status-danger-badge"
                                    >
                                      {row['Sig.']}
                                    </Badge>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </Card>

                {/* Sibling Card: LaTeX Publication Snippet (Never nested inside another Card) */}
                {ablationLatex && (
                  <Card className="glass-card rounded-3xl p-5 flex flex-col gap-3 animate-fade-up">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <FileCode2 className="size-3.5 text-[var(--criterion-semantic)]" strokeWidth={2.25} />
                        LaTeX Table (Academic Publication Snippet)
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={downloadAblationJson}
                          className="rounded-full glass-subsurface hover:bg-[var(--glass-surface-hover)] text-xs font-semibold h-7"
                        >
                          <Download className="size-3 mr-1" strokeWidth={2.25} />
                          Export JSON
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={downloadLatex}
                          className="rounded-full glass-subsurface hover:bg-[var(--glass-surface-hover)] text-xs font-semibold h-7"
                        >
                          <FileDown className="size-3 mr-1" strokeWidth={2.25} />
                          Download .tex
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={copyLatex}
                          className="rounded-full glass-subsurface hover:bg-[var(--glass-surface-hover)] text-xs font-semibold h-7"
                        >
                          {copiedLatex ? (
                            <>
                              <Check className="size-3 mr-1 text-[var(--status-pass)]" strokeWidth={2.25} />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="size-3 mr-1" strokeWidth={2.25} />
                              Copy LaTeX
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    <Textarea
                      readOnly
                      rows={5}
                      value={ablationLatex}
                      className="rounded-xl glass-subsurface text-xs font-mono text-foreground resize-none"
                    />

                    <div className="text-xs font-normal text-muted-foreground flex flex-wrap items-center gap-4 pt-1 border-t border-border">
                      <span>Significance:</span>
                      <span>*** p &lt; 0.001</span>
                      <span>** p &lt; 0.01</span>
                      <span>* p &lt; 0.05</span>
                      <span>ns: not significant</span>
                    </div>
                  </Card>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                TAB: SYSTEM SETTINGS
            ══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'settings' && (
              <div className="flex flex-col gap-6 max-w-4xl mx-auto animate-fade-up">
                <div>
                  <h1 className="text-xl font-semibold text-foreground inline-flex items-center gap-2">
                    <SlidersHorizontal className="size-5 text-[var(--accent-lime)] shrink-0" strokeWidth={2.25} />
                    System Configuration
                  </h1>
                  <p className="text-xs font-normal text-muted-foreground mt-0.5">
                    Adjust endpoint bindings, grading criterion weights, and threshold bounds.
                  </p>
                </div>

                {/* API Binding */}
                <Card className="glass-card rounded-3xl p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <Server className="size-4 text-[var(--criterion-semantic)]" strokeWidth={2.25} />
                    <h3 className="text-sm font-semibold text-foreground">
                      FastAPI Endpoint Connection
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-3 items-end">
                    <div className="flex-1 min-w-[220px] flex flex-col gap-1.5">
                      <Label htmlFor="api-url" className="text-xs font-semibold text-foreground">Server URL</Label>
                      <Input
                        id="api-url"
                        name="apiUrl"
                        value={apiUrl}
                        onChange={(e) => setApiUrl(e.target.value)}
                        className="rounded-xl glass-subsurface text-xs font-mono font-normal"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      {pingLatency !== null && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold status-pass-badge px-2.5 py-1 rounded-full">
                          <Zap className="size-3 shrink-0" strokeWidth={2.25} />
                          {pingLatency}ms
                        </span>
                      )}
                      <Button
                        variant="outline"
                        onClick={testPing}
                        className="rounded-full text-xs font-semibold glass-subsurface hover:bg-[var(--glass-surface-hover)]"
                      >
                        Test Connection
                      </Button>
                    </div>
                  </div>
                </Card>

                {/* Weights Sliders (using shadcn Slider) */}
                <Card className="glass-card rounded-3xl p-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-2">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="size-4 text-foreground" strokeWidth={2.25} />
                      <h3 className="text-sm font-semibold text-foreground">
                        Criterion Scoring Weights
                      </h3>
                      {(() => {
                        const sum = Math.round(
                          (weights.semantic +
                            weights.coverage +
                            weights.formality +
                            weights.grammar +
                            weights.logic) *
                            100
                        );
                        return (
                          <Badge
                            variant="outline"
                            className={`rounded-full text-[11px] font-semibold tabular-nums ${
                              sum === 100 ? 'status-pass-badge' : 'status-warn-badge'
                            }`}
                          >
                            Sum: {sum}%
                          </Badge>
                        );
                      })()}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Preset: <span className="text-foreground capitalize">{activePreset}</span>
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleNormalizeWeights}
                        className="rounded-full text-xs font-semibold h-7 px-3 glass-subsurface hover:bg-[var(--glass-surface-hover)]"
                      >
                        Normalize (20% each)
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      {
                        key: 'semantic',
                        label: 'Semantic Similarity',
                        icon: GitCompareArrows,
                        colorVar: 'var(--criterion-semantic)',
                      },
                      {
                        key: 'coverage',
                        label: 'Keyword Coverage',
                        icon: KeyRound,
                        colorVar: 'var(--criterion-coverage)',
                      },
                      {
                        key: 'formality',
                        label: 'Academic Formality',
                        icon: GraduationCap,
                        colorVar: 'var(--criterion-formality)',
                      },
                      {
                        key: 'grammar',
                        label: 'Grammar & Fluency',
                        icon: SpellCheck2,
                        colorVar: 'var(--criterion-grammar)',
                      },
                      {
                        key: 'logic',
                        label: 'Logical Coherence (NLI)',
                        icon: Puzzle,
                        colorVar: 'var(--criterion-logic)',
                      },
                    ].map(({ key, label, icon: CritIcon, colorVar }) => {
                      const k = key as keyof Weights;
                      const val = Math.round(weights[k] * 100);
                      return (
                        <div key={key} className="flex flex-col gap-2.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="inline-flex items-center gap-2 font-semibold text-foreground">
                              <CritIcon
                                className="size-3.5 shrink-0"
                                style={{ color: colorVar }}
                                strokeWidth={2.25}
                              />
                              {label}
                            </span>
                            <span className="font-semibold tabular-nums text-foreground">
                              {val}%
                            </span>
                          </div>
                          <Slider
                            min={0}
                            max={100}
                            step={5}
                            value={[val]}
                            onValueChange={(values) => handleWeightChange(k, values[0] / 100)}
                            aria-label={`${label} weight percentage`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {/* Thresholds Reference */}
                <Card className="glass-card rounded-3xl p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-[var(--accent-lime)]" strokeWidth={2.25} />
                    <h3 className="text-sm font-semibold text-foreground">
                      Scoring Thresholds Reference
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-normal text-muted-foreground">
                    <div className="p-3.5 glass-subsurface rounded-2xl flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                        <GitCompareArrows
                          className="size-3.5 text-[var(--criterion-semantic)] shrink-0"
                          strokeWidth={2.25}
                        />
                        Semantic Pass
                      </span>
                      <span>Correct: ≥ {thresholds.semantic_correct}</span>
                      <span>Partial: ≥ {thresholds.semantic_partial}</span>
                    </div>
                    <div className="p-3.5 glass-subsurface rounded-2xl flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                        <KeyRound
                          className="size-3.5 text-[var(--criterion-coverage)] shrink-0"
                          strokeWidth={2.25}
                        />
                        Keyword Coverage
                      </span>
                      <span>Target: ≥ {thresholds.coverage_correct}</span>
                      <span>Missing: &lt; {thresholds.coverage_missing}</span>
                    </div>
                    <div className="p-3.5 glass-subsurface rounded-2xl flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                        <Puzzle
                          className="size-3.5 text-[var(--criterion-logic)] shrink-0"
                          strokeWidth={2.25}
                        />
                        NLI Contradiction
                      </span>
                      <span>High Cap (40%): ≥ {thresholds.contradiction_high}</span>
                      <span>Moderate: ≥ {thresholds.contradiction_moderate}</span>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
