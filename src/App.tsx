import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import questionsData from '../input.json';

interface QuestionBase {
  id: string;
  category: string;
  type: string;
}

interface QuestionPrompt {
  text?: string;
  banner?: string;
  questions?: Array<{ id: string; text: string }>;
  skip_if_no?: boolean;
  balance_change?: {
    amount: number;
    direction: string;
    display: string;
    display_duration_ms: number;
  };
  time_limit_seconds?: number;
}

interface Question extends QuestionBase {
  control: QuestionPrompt;
  treatment: QuestionPrompt;
}

interface ResponseEntry {
  questionId: string;
  variant: string;
  answer: string;
  category: string;
}

const QUESTION_BANK: Question[] = questionsData.questions as Question[];
const INITIAL_BALANCE = 50;
const RESPONSE_TIME_SECONDS = 10;

const getRandomVariant = () => (Math.random() > 0.5 ? 'control' : 'treatment');

function QuizApp() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<ResponseEntry[]>([]);
  const [variantMap, setVariantMap] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'intro' | 'quiz' | 'complete' | 'saved'>('intro');
  const [showResultBanner, setShowResultBanner] = useState(false);
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [timeLeft, setTimeLeft] = useState(RESPONSE_TIME_SECONDS);
  const [popupAmount, setPopupAmount] = useState<number | null>(null);
  const navigate = useNavigate();

  const questions = useMemo(() => QUESTION_BANK, []);

  useEffect(() => {
    if (status !== 'quiz') return;

    setTimeLeft(RESPONSE_TIME_SECONDS);

    const feedbackTimer = window.setTimeout(() => {
      if (showResultBanner) {
        setShowResultBanner(false);
      }
      setPopupAmount(null);
    }, 1800);

    const countdownTimer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(countdownTimer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearTimeout(feedbackTimer);
      window.clearInterval(countdownTimer);
    };
  }, [currentIndex, showResultBanner, status]);

  const currentQuestion = questions[currentIndex];
  const currentVariant = variantMap[currentQuestion?.id] || 'control';

  const handleStart = () => {
    const assigned: Record<string, string> = {};
    questions.forEach((question) => {
      assigned[question.id] = getRandomVariant();
    });
    setVariantMap(assigned);
    setBalance(INITIAL_BALANCE);
    setTimeLeft(RESPONSE_TIME_SECONDS);
    setStatus('quiz');
  };

  const handleAnswer = (answer: string) => {
    const newResponse: ResponseEntry = {
      questionId: currentQuestion.id,
      variant: currentVariant,
      answer,
      category: currentQuestion.category,
    };
    const updatedResponses = [...responses, newResponse];
    setResponses(updatedResponses);
    setShowResultBanner(true);
    setTimeLeft(RESPONSE_TIME_SECONDS);

    if (answer === 'yes') {
      const amountRequested = currentQuestion[currentVariant as keyof Question] as QuestionPrompt;
      const requestedAmount = amountRequested.balance_change?.amount ?? 1;
      setPopupAmount(requestedAmount);
      setBalance((prev) => Math.max(0, prev - requestedAmount));
    }

    if (currentIndex === questions.length - 1) {
      setStatus('complete');
      return;
    }

    setTimeout(() => {
      setCurrentIndex((prev) => prev + 1);
      setShowResultBanner(false);
    }, 500);
  };

  const saveResults = () => {
    const payload = {
      createdAt: new Date().toISOString(),
      responses,
      variantSummary: Object.values(variantMap).reduce<Record<string, number>>((acc, variant) => {
        acc[variant] = (acc[variant] || 0) + 1;
        return acc;
      }, {}),
    };

    localStorage.setItem('human-centric-quiz-results', JSON.stringify(payload));
    setStatus('saved');
  };

  const resetQuiz = () => {
    setCurrentIndex(0);
    setResponses([]);
    setVariantMap({});
    setBalance(INITIAL_BALANCE);
    setTimeLeft(RESPONSE_TIME_SECONDS);
    setStatus('intro');
    setShowResultBanner(false);
    setPopupAmount(null);
  };

  const renderPrompt = () => {
    if (!currentQuestion) return null;

    const prompt = currentQuestion[currentVariant as keyof Question] as QuestionPrompt;
    if (currentQuestion.type === 'sequential') {
      const steps = prompt.questions || [];
      return (
        <div className="message-stack">
          {steps.map((step) => (
            <div className="message-row" key={step.id}>
              <div className="avatar">🙂</div>
              <div className="bubble">
                <div className="bubble-header">{currentQuestion.category}</div>
                <p>{step.text}</p>
              </div>
            </div>
          ))}
          <div className="message-row">
            <div className="avatar">🙂</div>
            <div className="bubble">
              <button className="primary" onClick={() => handleAnswer('yes')}>
                Yes
              </button>
              <button className="secondary" onClick={() => handleAnswer('no')}>
                No
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="message-stack">
        <div className="message-row">
          <div className="avatar">🙂</div>
          <div className="bubble">
            <div className="bubble-header">{currentQuestion.category}</div>
            {prompt.banner ? <div className="banner">{prompt.banner}</div> : null}
            <p>{prompt.text}</p>
          </div>
        </div>
        <div className="message-row">
          <div className="avatar">🙂</div>
          <div className="bubble action-row">
            <button className="primary" onClick={() => handleAnswer('yes')}>
              Yes
            </button>
            <button className="secondary" onClick={() => handleAnswer('no')}>
              No
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="app-shell">
      <div className="top-summary">
        <div className="summary-stats">
          <div className="summary-row">
            <div className="stat-pill stat-pill--balance" aria-label={`Balance: $${balance}`}>
              <span className="sr-only">Balance: ${balance}</span>
              <span className="stat-text">
                <span className="stat-label">Balance: </span>
                <strong className="stat-value">${balance}</strong>
              </span>
            </div>
            <div className="stat-pill stat-pill--timer" aria-label={`Time to reply: ${timeLeft}s`}>
              <span className="stat-text">
                <span className="stat-label">Time to reply: </span>
                <strong className="stat-value">{timeLeft}s</strong>
              </span>
            </div>
          </div>
          {showResultBanner ? (
            <div className="feedback feedback-inline">
              {popupAmount !== null ? `You gave $${popupAmount}` : 'Response recorded'}
            </div>
          ) : null}
        </div>
      </div>

      <div className="phone-frame">
        <header className="topbar">
          <div>
            <h1>Human Centric Quiz</h1>
            <p>Chat-style experiment with random variants</p>
          </div>
        </header>

        {status === 'intro' && (
          <main className="intro-screen">
            <div className="bubble large">
              <div className="hero-card">
                <div className="hero-badge">Starting balance</div>
                <div className="hero-amount">$50</div>
                <p>Each prompt gives you a short window to accept or decline.</p>
              </div>
              <button className="primary" onClick={handleStart}>Start Quiz</button>
              <button className="secondary link-button" onClick={() => navigate('/results')}>
                View Results
              </button>
            </div>
          </main>
        )}

        {status === 'quiz' && (
          <main className="chat-area">
            {renderPrompt()}
            <div className="progress">
              Question {Math.min(currentIndex + 1, questions.length)} of {questions.length}
            </div>
          </main>
        )}

        {status === 'complete' && (
          <main className="intro-screen">
            <div className="bubble large">
              <p>All questions are complete. Save your results to keep them for review.</p>
              <button className="primary" onClick={saveResults}>Save Results</button>
              <button className="secondary" onClick={resetQuiz}>Restart</button>
            </div>
          </main>
        )}

        {status === 'saved' && (
          <main className="intro-screen">
            <div className="bubble large">
              <p>Results saved locally in this browser.</p>
              <button className="primary" onClick={resetQuiz}>Take Again</button>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}

function ResultsPage() {
  const savedResults = localStorage.getItem('human-centric-quiz-results');
  const results = savedResults ? JSON.parse(savedResults) : null;

  return (
    <div className="app-shell">
      <div className="phone-frame">
        <header className="topbar">
          <div>
            <h1>Results</h1>
            <p>Saved quiz responses</p>
          </div>
        </header>
        <main className="intro-screen">
          <div className="bubble large">
            {results ? (
              <>
                <p>Saved at {new Date(results.createdAt).toLocaleString()}</p>
                <p>{results.responses?.length || 0} responses recorded</p>
                <p>Variant mix: {JSON.stringify(results.variantSummary || {})}</p>
              </>
            ) : (
              <p>No results have been saved yet.</p>
            )}
            <Link className="secondary link-button" to="/">Back</Link>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  const Router = import.meta.env.MODE === 'test' ? MemoryRouter : BrowserRouter;

  return (
    <Router initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<QuizApp />} />
        <Route path="/results" element={<ResultsPage />} />
      </Routes>
    </Router>
  );
}

export default App;
