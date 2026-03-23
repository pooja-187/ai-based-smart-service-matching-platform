import React, { useState, useEffect, useRef, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import {
    Send, Sparkles, CheckCircle2,
    Wrench, Zap, Droplets, Wifi, Leaf,
    ChefHat, Car, BookOpen,
    MessageSquare, TrendingUp, Star, RefreshCw, Mic, Languages
} from 'lucide-react';
import ProviderSelection from '../../components/ProviderSelection';
import ChatModal from '../../components/ChatModal';
import '../../assets/requester-dashboard.css';

const API = 'http://localhost:5001/api';

/* ── Service category matcher ── */
const CATEGORIES = [
    { key: 'electrical', label: 'Electrical', icon: Zap, color: '#f59e0b', keywords: ['fan', 'light', 'wire', 'switch', 'power', 'bulb', 'electric', 'socket', 'plug', 'fuse', 'voltage', 'circuit', 'ac', 'air condition', 'ഫാൻ', 'ലൈറ്റ്', 'കറന്റ്', 'पंखा', 'लाइट', 'बिजली'] },
    { key: 'plumbing', label: 'Plumbing', icon: Droplets, color: '#3b82f6', keywords: ['pipe', 'water', 'leak', 'tap', 'drain', 'flush', 'toilet', 'sink', 'bathroom', 'plumb', 'pump', 'tank', 'വെള്ളം', 'പൈപ്പ്', 'पानी', 'पाइप', 'नल'] },
    { key: 'it', label: 'IT Support', icon: Wifi, color: '#8b5cf6', keywords: ['laptop', 'computer', 'wifi', 'internet', 'network', 'phone', 'software', 'printer', 'router', 'virus', 'hack', 'keyboard', 'mouse', 'screen', 'ലാപ്‌ടോപ്പ്‌', 'കമ്പ്യൂട്ടർ', 'ഫോൺ', 'कंप्यूटर', 'लैपटॉप', 'फोन'] },
    { key: 'repair', label: 'General Repair', icon: Wrench, color: '#ef4444', keywords: ['broken', 'repair', 'fix', 'door', 'window', 'lock', 'furniture', 'table', 'chair', 'wall', 'ceiling', 'roof', 'paint', 'കേടായി', 'നന്നാക്കണം', 'വാതിൽ', 'टूटी', 'मरम्मत', 'कुर्सी', 'दरवाजा'] },
    { key: 'gardening', label: 'Gardening', icon: Leaf, color: '#10b981', keywords: ['garden', 'plant', 'grass', 'tree', 'lawn', 'weed', 'soil', 'flower', 'trim', 'prune', 'പൂന്തോട്ടം', 'ചെടി', 'പുല്ല്', 'മരം', 'बगीचा', 'पौधा', 'घास', 'पेड़'] },
    { key: 'cooking', label: 'Cooking', icon: ChefHat, color: '#f97316', keywords: ['cook', 'meal', 'food', 'kitchen', 'chef', 'catering', 'lunch', 'dinner', 'breakfast', 'ഭക്ഷണം', 'പാചകം', 'खाना', 'रसोई', 'पकाना'] },
    { key: 'transport', label: 'Transport', icon: Car, color: '#06b6d4', keywords: ['transport', 'move', 'shift', 'delivery', 'load', 'carry', 'vehicle', 'goods', 'shifting', 'സാധനങ്ങൾ', 'വാഹനം', 'മാറ്റുക', 'सामान', 'गाड़ी', 'शिफ्ट'] },
    { key: 'tutoring', label: 'Tutoring', icon: BookOpen, color: '#ec4899', keywords: ['tutor', 'teach', 'study', 'exam', 'maths', 'english', 'science', 'homework', 'lesson', 'class', 'പഠിക്കണം', 'ട്യൂഷൻ', 'ക്ലാസ്സ്', 'पढ़ाई', 'ट्यूशन', 'क्लास'] },
];

function detectCategory(text) {
    const lower = text.toLowerCase();
    for (const cat of CATEGORIES) {
        if (cat.keywords.some(k => lower.includes(k))) return cat;
    }
    return null;
}

/* ── Bot dialogue engine ── */
const BOT_STATES = { GREETING: 0, GOT_PROBLEM: 1, GOT_DETAIL: 2, CONFIRM: 3, DONE: 4 };

function isRelevantAnswer(text, state) {
    const lower = text.toLowerCase().trim();
    if (state === BOT_STATES.GOT_PROBLEM) {
        // user is answering context detail
        if (lower.length < 2) return false;
        const gibberish = ['hi', 'hello', 'hey', 'what', 'ok', 'okay', 'idk', 'dont know'];
        if (gibberish.includes(lower)) return false;
        if (/^(.)\1+$/.test(lower)) return false; // Catches "aaa", "..."
        return true;
    }
    if (state === BOT_STATES.GOT_DETAIL) {
        // user is answering urgency
        return /urgent|ഇന്ന്|അത്യാവശ്യം|आज|normal|ദിവസത്തിനുള്ളിൽ|दिनों|flexible|എപ്പോഴെങ്കിലും|कभी|today|tomorrow|week|days|soon/i.test(lower);
    }
    if (state === BOT_STATES.CONFIRM) {
        return /yes|sure|ok|submit|go|please|yep|yeah|അതെ|ശരി|കുഴപ്പമില്ല|हाँ|हा|ठीक|no|cancel|stop|നൽകവേണ്ട|ഇല്ല|नहीं/i.test(lower);
    }
    return true; // GREETING handles validation via detectCategory
}

function getBotResponse(userText, state, detectedCat, userName, lang = 'en-US') {
    const isMl = lang === 'ml-IN';
    const isHi = lang === 'hi-IN';

    switch (state) {
        case BOT_STATES.GREETING:
            const cat = detectCategory(userText);
            if (cat) {
                let contextQ = '';
                if (cat.key === 'electrical') contextQ = isMl ? 'തീപ്പൊരിളോ കരിഞ്ഞ മണമോ ഉണ്ടോ?' : isHi ? 'क्या कोई चिंगारी या जलने की गंध आ रही है?' : 'Could you specify if there are any sparks or burning smells?';
                else if (cat.key === 'plumbing') contextQ = isMl ? 'വെള്ളം ഒരുപാട് ചോരുന്നുണ്ടോ? വാൽവ് അടക്കാൻ കഴിഞ്ഞോ?' : isHi ? 'क्या बहुत ज़्यादा पानी लीक हो रहा है? क्या आपने मुख्य वाल्व बंद कर दिया है?' : 'Is it heavily leaking? Have you managed to turn off the main water valve?';
                else if (cat.key === 'it') contextQ = isMl ? 'സ്ക്രീനിൽ എന്തെങ്കിലും എറർ മെസ്സേജ് കാണിക്കുന്നുണ്ടോ?' : isHi ? 'क्या स्क्रीन पर कोई त्रुटि संदेश आ रहा है?' : 'Are you seeing any specific error messages on the screen?';
                else if (cat.key === 'repair') contextQ = isMl ? 'എന്താണ് കൃത്യമായി തകർന്നത്? മരമാണോ ഇരുമ്പാണോ?' : isHi ? 'बिल्कुल क्या टूटा है? क्या यह लकड़ी या धातु है?' : 'What exactly is broken? Is it wood, metal, or something else?';
                else if (cat.key === 'transport') contextQ = isMl ? 'ഏത് സ്ഥലത്തേക്കാണ് മാറ്റേണ്ടത്?' : isHi ? 'इसे कहाँ ले जाना है?' : 'Where do you need these items moved to?';
                else contextQ = isMl ? 'കൂടുതൽ വിവരങ്ങൾ നൽകാമോ? (എപ്പോഴാണ് സംഭവിച്ചത്, എവിടെയാണ്)' : isHi ? 'क्या आप थोड़ी और जानकारी दे सकते हैं? (यह कब हुआ और आप कहाँ हैं)' : 'Can you give me a bit more detail? For example — when did this happen, and where are you located?';

                const text = isMl ? `നിങ്ങൾക്ക് **${cat.label}** സേവനം ആവശ്യമാണെന്ന് ഞാൻ മനസ്സിലാക്കുന്നു! 🎯 ${contextQ}`
                    : isHi ? `मुझे समझ आ गया कि आपको **${cat.label}** सेवा की आवश्यकता है! 🎯 ${contextQ}`
                        : `I see you need help with **${cat.label}** services! 🎯 ${contextQ}`;
                return { text, nextState: BOT_STATES.GOT_PROBLEM, category: cat };
            }
            const noMatchText = isMl ? `സമ്പര്‍ക്കത്തിന് നന്ദി! ഏത് തരത്തിലുള്ള സേവനമാണ് വേണ്ടതെന്ന് എനിക്ക് വ്യക്തമായില്ല. ഒന്നുകൂടി വിശദീകരിക്കാമോ? ഉദാഹരണത്തിന്: "എന്റെ ഫാൻ പ്രവർത്തിക്കുന്നില്ല".`
                : isHi ? `संपर्क करने के लिए धन्यवाद! मुझे सेवा का प्रकार समझ नहीं आया। क्या आप इसे अलग तरीके से बता सकते हैं? उदाहरण के लिए: "मेरा पंखा काम नहीं कर रहा है"।`
                    : `Thanks for reaching out! I didn't quite catch the service type. Could you describe it differently? For example: *"my fan stopped working"*.`;
            return { text: noMatchText, nextState: BOT_STATES.GREETING, category: null };

        case BOT_STATES.GOT_PROBLEM:
            if (!isRelevantAnswer(userText, BOT_STATES.GOT_PROBLEM)) {
                return {
                    text: isMl ? `ക്ഷമിക്കണം, എനിക്ക് കൃത്യമായി മനസ്സിലായില്ല. പ്രശ്നത്തെക്കുറിച്ച് വിവരങ്ങൾ നൽകാമോ?`
                        : isHi ? `माफ़ करें, मुझे समझ नहीं आया। क्या आप समस्या के बारे में और जानकारी दे सकते हैं?`
                            : `I didn't quite catch that. Could you please provide a few more specific details about the issue?`,
                    nextState: BOT_STATES.GOT_PROBLEM, category: detectedCat
                };
            }
            const detailText = isMl ? `മനസ്സിലായി! 📝 നിങ്ങളുടെ ആവശ്യം ഞാൻ രേഖപ്പെടുത്തിയിട്ടുണ്ട്. ഇത് എത്രത്തോളം അത്യാവശ്യമാണ്?\n\n• **Urgent** — ഇന്ന് തന്നെ സഹായം വേണം\n• **Normal** — 2-3 ദിവസത്തിനുള്ളിൽ\n• **Flexible** — എപ്പോഴെങ്കിലും`
                : isHi ? `समझ गया! 📝 मैंने आपका अनुरोध नोट कर लिया है। यह कितना जरूरी है?\n\n• **Urgent** — आज ही मदद चाहिए\n• **Normal** — 2-3 दिनों के भीतर\n• **Flexible** — कभी भी`
                    : `Got it! 📝 I've noted your request. How urgent is this?\n\n• **Urgent** — Need help today\n• **Normal** — Within 2–3 days\n• **Flexible** — Anytime this week`;
            return { text: detailText, nextState: BOT_STATES.GOT_DETAIL, category: detectedCat };

        case BOT_STATES.GOT_DETAIL:
            if (!isRelevantAnswer(userText, BOT_STATES.GOT_DETAIL)) {
                return {
                    text: isMl ? `ദയവായി ഒരു സമയം തിരഞ്ഞെടുക്കുക: Urgent, Normal, അല്ലെങ്കിൽ Flexible?`
                        : isHi ? `कृपया एक समय चुनें: Urgent, Normal, या Flexible?`
                            : `Could you please specify the urgency? (e.g., Urgent, Normal, or Flexible)`,
                    nextState: BOT_STATES.GOT_DETAIL, category: detectedCat
                };
            }
            const confirmText = isMl ? `ശരി. ഒന്നുകൂടി ഉറപ്പിക്കാൻ:\n\n**സേവനം:** ${detectedCat.label}\n\nസഹായിയെ കണ്ടെത്താൻ ഈ അപേക്ഷ സമർപ്പിക്കട്ടെ? (**അതെ** അല്ലെങ്കിൽ **അല്ല** എന്ന് മറുപടി നൽകുക)`
                : isHi ? `बिल्कुल सही। बस पुष्टि करने के लिए:\n\n**सेवा:** ${detectedCat.label}\n\nक्या मुझे हेल्पर खोजने के लिए यह अनुरोध सबमिट करना चाहिए? (**हाँ** या **नहीं** में उत्तर दें)`
                    : `Perfect. I'm ready to find verified helpers near you for this job. Shall I **submit this request** now?`;
            return { text: confirmText, nextState: BOT_STATES.CONFIRM, category: detectedCat };

        case BOT_STATES.CONFIRM:
            if (!isRelevantAnswer(userText, BOT_STATES.CONFIRM)) {
                return {
                    text: isMl ? `ദയവായി 'അതെ' അല്ലെങ്കിൽ 'അല്ല' എന്ന് മറുപടി നൽകുക.`
                        : isHi ? `कृपया 'हाँ' या 'नहीं' में उत्तर दें।`
                            : `Please reply with 'Yes' to submit, or 'No' to cancel.`,
                    nextState: BOT_STATES.CONFIRM, category: detectedCat
                };
            }
            const yes = /yes|sure|ok|submit|go|please|yep|yeah|അതെ|ശരി|കുഴപ്പമില്ല|हाँ|हा|ठीक/i.test(userText);
            if (yes) {
                return { text: '', nextState: BOT_STATES.DONE, category: detectedCat, submitted: true };
            }
            const noText = isMl ? `കുഴപ്പമില്ല! നമുക്ക് ആദ്യം മുതൽ തുടങ്ങാം. ഇന്ന് നിങ്ങൾക്ക് എന്താണ് സഹായം വേണ്ടത്?`
                : isHi ? `कोई बात नहीं! आइए फिर से शुरू करते हैं। आज आपको किस चीज़ में मदद चाहिए?`
                    : `No worries! Feel free to describe any other issue you need help with.`;
            return { text: noText, nextState: BOT_STATES.GREETING, category: null };

        default:
            const defaultText = isMl ? `✨ നിങ്ങളുടെ അപേക്ഷ പരിഗണനയിലാണ്. മറ്റെന്തെങ്കിലും സഹായം ആവശ്യമുണ്ടോ?`
                : isHi ? `✨ आपके अनुरोध पर कार्रवाई की जा रही है। क्या आपको किसी अन्य चीज़ में मदद चाहिए?`
                    : `✨ Your request is being processed. Is there anything else I can help you with today?`;
            return { text: defaultText, nextState: BOT_STATES.GREETING, category: null };
    }
}

/* ── Format markdown-lite ── */
function FormattedText({ text }) {
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
        <span>
            {parts.map((p, i) => {
                if (p.startsWith('**') && p.endsWith('**'))
                    return <strong key={i}>{p.slice(2, -2)}</strong>;
                if (p.startsWith('*') && p.endsWith('*'))
                    return <em key={i}>{p.slice(1, -1)}</em>;
                return p.split('\n').map((line, j) => (
                    <React.Fragment key={`${i}-${j}`}>{j > 0 && <br />}{line}</React.Fragment>
                ));
            })}
        </span>
    );
}

/* ── Quick chips (suggestion prompts) ── */
const QUICK_CHIPS = [
    'My fan is not working',
    'Water pipe is leaking',
    'WiFi router needs setup',
    'Need house painting',
    'AC stopped cooling',
    'Drain is clogged',
];

const STATUS_META = {
    OPEN: { label: 'Open', color: '#8b5cf6', bg: '#f3f0ff' },
    MATCHED: { label: 'Matched', color: '#3b82f6', bg: '#eff6ff' },
    IN_PROGRESS: { label: 'In Progress', color: '#f97316', bg: '#fff7ed' },
    COMPLETED: { label: 'Completed', color: '#10b981', bg: '#f0fdf4' },
    CANCELLED: { label: 'Cancelled', color: '#ef4444', bg: '#fef2f2' },
};

/* ════════════════════════════════════════
   REQUESTER DASHBOARD
════════════════════════════════════════ */
export default function RequesterDashboard() {
    const { user } = useContext(AuthContext);

    /* ── Real requests from DB ── */
    const [myRequests, setMyRequests] = useState([]);
    const [loadingReqs, setLoadingReqs] = useState(true);

    /* ── Voice Input & Language ── */
    const [inputLanguage, setInputLanguage] = useState('en-US'); /* en-US, ml-IN, hi-IN */
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);
    const initialTextRef = useRef(''); // Tracks text before mic is turned on

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            // Using continuous=false and interimResults=false is the most stable across Chrome/Edge
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = false;

            recognitionRef.current.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                if (transcript) {
                    setInputText(prev => prev ? prev + ' ' + transcript : transcript);
                }
            };

            recognitionRef.current.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                let errorMsg = `Microphone Error: ${event.error}`;

                if (event.error === 'not-allowed') {
                    errorMsg = 'Microphone access is blocked! Please click the lock icon next to the URL, allow the microphone, and refresh the page.';
                } else if (event.error === 'no-speech') {
                    errorMsg = 'No voice detected! Your microphone might be muted, or the browser cannot hear you. Try speaking louder or check your system microphone settings.';
                } else if (event.error === 'audio-capture') {
                    errorMsg = 'No microphone found! Please ensure your microphone is plugged in and working properly.';
                } else if (event.error === 'network') {
                    errorMsg = 'Network error! Speech recognition requires an active internet connection.';
                }

                alert(errorMsg);
                setIsListening(false);
            };

            recognitionRef.current.onend = () => {
                setIsListening(false);
            };
        }
    }, []);

    // Update language dynamically without recreating instance
    useEffect(() => {
        if (recognitionRef.current) {
            recognitionRef.current.lang = inputLanguage;
        }
    }, [inputLanguage]);

    const toggleListening = () => {
        if (!recognitionRef.current) {
            alert('Your browser does not support voice input. Try Chrome or Edge.');
            return;
        }
        if (isListening) {
            try {
                recognitionRef.current.stop();
            } catch (e) {
                console.error('Stop error', e);
            }
            setIsListening(false);
        } else {
            try {
                // Apply language immediately before starting
                recognitionRef.current.lang = inputLanguage;
                recognitionRef.current.start();
                setIsListening(true);
            } catch (error) {
                console.error('Failed to start speech recognition:', error);
                alert('Could not start microphone. Please check your browser permissions.');
                setIsListening(false);
            }
        }
    };

    const fetchMyRequests = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/requests/mine`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setMyRequests(data.requests || []);
        } catch (e) {
            console.error('Failed to load requests', e);
        } finally {
            setLoadingReqs(false);
        }
    };

    useEffect(() => { fetchMyRequests(); }, []);

    /* Derived stats */
    const stats = [
        { icon: MessageSquare, label: 'Total Requests', value: myRequests.length, color: '#8b5cf6' },
        { icon: CheckCircle2, label: 'Completed', value: myRequests.filter(r => r.status === 'COMPLETED').length, color: '#10b981' },
        { icon: TrendingUp, label: 'Active', value: myRequests.filter(r => ['OPEN', 'MATCHED', 'IN_PROGRESS'].includes(r.status)).length, color: '#3b82f6' },
        { icon: Star, label: 'Avg Rating', value: '—', color: '#f59e0b' },
    ];

    /* ── Chat state ── */
    const [messages, setMessages] = useState([
        {
            id: 0, from: 'bot',
            text: `Hi ${user?.name?.split(' ')[0] || 'there'}! 👋 I'm your **Match.io assistant**. Tell me what service you need — just describe it naturally, like:\n\n*"My fan is not working and needs repair"*`,
        },
    ]);
    const [inputText, setInputText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [botState, setBotState] = useState(BOT_STATES.GREETING);
    const [detectedCat, setDetectedCat] = useState(null);
    // Use a ref (not state) so submitRequest always reads the LATEST values
    const chatDataRef = useRef({ problem: '', detail: '', urgency: 'normal', category: null });
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    /* ── Match Selection State ── */
    const [matchingHelpers, setMatchingHelpers] = useState([]);
    const [showSelection, setShowSelection] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchMatchingHelpers = async (catKey) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/requests/matching-helpers?category=${catKey}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setMatchingHelpers(data.helpers || []);
        } catch (e) {
            console.error('Failed to load matching helpers', e);
        }
    };

    /* ── Active Chat Modal State ── */
    const [chatOpen, setChatOpen] = useState(false);
    const [activeChatReq, setActiveChatReq] = useState(null);

    /* ── Polling for status updates ── */
    useEffect(() => {
        const interval = setInterval(() => {
            if (!chatOpen) fetchMyRequests();
        }, 12000); // Check for matches every 12 seconds
        return () => clearInterval(interval);
    }, [chatOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    /* ── Submit to real API ── */
    const submitRequest = async (targetHelperIds = []) => {
        const { problem, detail, urgency, category } = chatDataRef.current;
        setIsSubmitting(true);
        try {
            const payload = {
                title: (problem || 'Service Request').slice(0, 120),
                description: `${problem}\n\nAdditional details: ${detail}`.trim(),
                category: category?.key || category || 'general',
                urgency: urgency || 'normal',
                targetHelperIds // Pass selected helpers if any
            };
            console.log('--- SUBMITTING REQUEST ---', payload);

            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/requests`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok) {
                await fetchMyRequests();
                setShowSelection(false);
                setIsSubmitting(false);
                return { ok: true };
            } else {
                console.error('Submit error:', data.message);
                setIsSubmitting(false);
                return { ok: false, error: data.message };
            }
        } catch (e) {
            console.error('Submit failed', e);
            setIsSubmitting(false);
            return { ok: false, error: e.message };
        }
    };

    const sendMessage = async (text) => {
        const trimmed = text.trim();
        if (!trimmed || isTyping) return;

        // Stop mic if it was listening when they send the message
        if (isListening && recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch (e) { }
            setIsListening(false);
        }

        const userMsg = { id: Date.now(), from: 'user', text: trimmed };
        setMessages(prev => [...prev, userMsg]);
        setInputText('');
        setIsTyping(true);

        await new Promise(r => setTimeout(r, 900 + Math.random() * 600));

        const response = getBotResponse(trimmed, botState, detectedCat, user?.name, inputLanguage);

        // Update parsed data only if the response was valid and we are advancing states
        if (response.nextState !== botState) {
            if (botState === BOT_STATES.GREETING) {
                chatDataRef.current.problem = trimmed;
            } else if (botState === BOT_STATES.GOT_PROBLEM) {
                chatDataRef.current.detail = trimmed;
            } else if (botState === BOT_STATES.GOT_DETAIL) {
                const u = /urgent|ഇന്ന്|അത്യാവശ്യം|आज|today/i.test(trimmed) ? 'urgent' : /flexible|എപ്പോഴെങ്കിലും|कभी|anytime/i.test(trimmed) ? 'flexible' : 'normal';
                chatDataRef.current.urgency = u;
            }
        }

        if (response.category) {
            setDetectedCat(response.category);
            chatDataRef.current.category = response.category; // sync update
        }
        setBotState(response.nextState);

        // On user confirming — Fetch helpers and show selection
        if (response.submitted) {
            await fetchMatchingHelpers(response.category?.key || 'general');
            setShowSelection(true);

            setMessages(prev => [
                ...prev,
                { id: Date.now() + 1, from: 'bot', text: "Searching for verified professionals who can help you with this... 🔍", category: response.category },
            ]);
        } else {
            setMessages(prev => [
                ...prev,
                { id: Date.now() + 1, from: 'bot', text: response.text, category: response.category },
            ]);
        }
        setIsTyping(false);
    };

    const handleChip = (chip) => sendMessage(chip);
    const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputText); } };

    /* ── helpers for request list ── */
    const timeAgo = (isoStr) => {
        const diff = Date.now() - new Date(isoStr).getTime();
        const m = Math.floor(diff / 60000);
        if (m < 60) return `${m}m ago`;
        const h = Math.floor(m / 60);
        if (h < 24) return `${h}h ago`;
        return `${Math.floor(h / 24)}d ago`;
    };

    return (
        <div className="rd-layout">

            {/* ══ LEFT COLUMN — Stats + Requests ══ */}
            <div className="rd-left">

                {/* Stat cards */}
                <div className="rd-stats">
                    {stats.map((s, i) => {
                        const Icon = s.icon;
                        return (
                            <div key={i} className="rd-stat-card">
                                <div className="rd-stat-icon" style={{ background: `${s.color}18`, color: s.color }}>
                                    <Icon size={18} />
                                </div>
                                <div>
                                    <div className="rd-stat-val">{s.value}</div>
                                    <div className="rd-stat-lbl">{s.label}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Services Grid */}
                <div className="rd-services-grid">
                    <h4 className="rd-section-title">Browse Services</h4>
                    <div className="rd-services">
                        {CATEGORIES.map((cat) => {
                            const Icon = cat.icon;
                            return (
                                <button
                                    key={cat.key}
                                    className="rd-service-chip"
                                    style={{ '--cat-color': cat.color }}
                                    onClick={() => sendMessage(`I need ${cat.label} service`)}
                                >
                                    <Icon size={16} />
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Recent Requests — real data */}
                <div className="rd-panel">
                    <div className="rd-panel-header">
                        <h4 className="rd-section-title" style={{ margin: 0 }}>Recent Requests</h4>
                        <button className="rd-refresh-btn" onClick={fetchMyRequests} title="Refresh">
                            <RefreshCw size={14} />
                        </button>
                    </div>
                    <div className="rd-request-list">
                        {loadingReqs && (
                            <div className="rd-empty">Loading…</div>
                        )}
                        {!loadingReqs && myRequests.length === 0 && (
                            <div className="rd-empty">No requests yet. Use the chat to submit one! 💬</div>
                        )}
                        {!loadingReqs && myRequests.map(req => {
                            const cat = CATEGORIES.find(c => c.key === req.category);
                            const Icon = cat?.icon || Wrench;
                            const sm = STATUS_META[req.status] || STATUS_META['OPEN'];
                            return (
                                <div key={req.id} className="rd-request-item">
                                    <div className="rd-req-icon" style={{ background: `${cat?.color || '#64748b'}18`, color: cat?.color || '#64748b' }}>
                                        <Icon size={16} />
                                    </div>
                                    <div className="rd-req-info">
                                        <span className="rd-req-title">{req.title}</span>
                                        <span className="rd-req-time">{timeAgo(req.createdAt)}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                        {['MATCHED', 'IN_PROGRESS', 'COMPLETED'].includes(req.status) && (
                                            <button
                                                className="rd-chat-helper-btn"
                                                onClick={() => {
                                                    setActiveChatReq(req);
                                                    setChatOpen(true);
                                                }}
                                                title={req.status === 'COMPLETED' ? 'View chat history' : 'Chat with Helper'}
                                                style={{
                                                    background: req.status === 'COMPLETED' ? '#f0fdf4' : '#3b82f6',
                                                    border: '1px solid ' + (req.status === 'COMPLETED' ? '#bbf7d0' : 'transparent'),
                                                    cursor: 'pointer',
                                                    color: req.status === 'COMPLETED' ? '#15803d' : '#fff',
                                                    padding: '6px 12px', display: 'flex',
                                                    alignItems: 'center', justifyContent: 'center',
                                                    borderRadius: '8px', fontSize: '0.72rem', fontWeight: 600,
                                                    gap: '5px'
                                                }}
                                            >
                                                <MessageSquare size={14} />
                                                {req.status === 'COMPLETED' ? 'History' : 'Chat'}
                                            </button>
                                        )}
                                        <span className="rd-req-status" style={{ color: sm.color, background: sm.bg }}>
                                            {sm.label}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ══ RIGHT COLUMN — Chatbot ══ */}
            <div className="rd-chatbot" style={{ position: 'relative' }}>

                {/* Provider Selection Overlay */}
                {showSelection && (
                    <ProviderSelection
                        helpers={matchingHelpers}
                        isSubmitting={isSubmitting}
                        onCancel={() => setShowSelection(false)}
                        onConfirm={async (selectedIds) => {
                            const resData = await submitRequest(selectedIds);
                            const msgs = {
                                'en-US': { success: `✅ **Request saved!** ${selectedIds.length > 0 ? `${selectedIds.length} helpers` : 'Verified helpers nearby'} have been notified.`, error: `⚠️ Error: ${resData.error}` },
                                'ml-IN': { success: `✅ **അപേക്ഷ സമർപ്പിച്ചു!** അടുത്തുള്ള സഹായികളെ അറിയിച്ചിട്ടുണ്ട്.`, error: `⚠️ Error: ${resData.error}` },
                                'hi-IN': { success: `✅ **अनुरोध सहेजा गया!** आस-पास के हेल्पर्स को सूचित कर दिया गया है.`, error: `⚠️ Error: ${resData.error}` }
                            };
                            const botText = resData.ok ? (msgs[inputLanguage]?.success || msgs['en-US'].success) : (msgs[inputLanguage]?.error || msgs['en-US'].error);
                            setMessages(prev => [
                                ...prev,
                                { id: Date.now() + 1, from: 'bot', text: botText, category: chatDataRef.current.category },
                            ]);
                        }}
                    />
                )}

                {/* Chat Header */}
                <div className="rd-chat-header">
                    <div className="rd-chat-header-left">
                        <div className="rd-bot-avatar">
                            <Sparkles size={20} />
                        </div>
                        <div>
                            <div className="rd-bot-name">Match Assistant</div>
                            <div className="rd-bot-status">
                                <span className="rd-status-dot"></span>
                                Always online
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {/* Language Selector */}
                        <div className="rd-lang-selector">
                            <Languages size={15} />
                            <select value={inputLanguage} onChange={e => setInputLanguage(e.target.value)}>
                                <option value="en-US">English</option>
                                <option value="ml-IN">മലയാളം</option>
                                <option value="hi-IN">हिन्दी</option>
                            </select>
                        </div>

                        {detectedCat && (
                            <div className="rd-detected-cat" style={{ '--cat-color': detectedCat.color }}>
                                {React.createElement(detectedCat.icon, { size: 13 })}
                                {detectedCat.label}
                            </div>
                        )}
                    </div>
                </div>

                {/* Messages */}
                <div className="rd-messages">
                    {messages.map(msg => (
                        <div key={msg.id} className={`rd-msg-wrap ${msg.from}`}>
                            {msg.from === 'bot' && (
                                <div className="rd-msg-avatar">
                                    <Sparkles size={14} />
                                </div>
                            )}
                            <div className={`rd-bubble ${msg.from}`}>
                                <FormattedText text={msg.text} />
                                {msg.from === 'bot' && msg.category && (
                                    <div className="rd-bubble-tag" style={{ '--cat-color': msg.category.color }}>
                                        {React.createElement(msg.category.icon, { size: 11 })}
                                        {msg.category.label}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}

                    {/* Typing indicator */}
                    {isTyping && (
                        <div className="rd-msg-wrap bot">
                            <div className="rd-msg-avatar"><Sparkles size={14} /></div>
                            <div className="rd-bubble bot rd-typing">
                                <span></span><span></span><span></span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Quick chips */}
                {botState === BOT_STATES.GREETING && !isTyping && (
                    <div className="rd-chips">
                        {QUICK_CHIPS.map((chip, i) => (
                            <button key={i} className="rd-chip" onClick={() => handleChip(chip)}>
                                {chip}
                            </button>
                        ))}
                    </div>
                )}

                {/* Input */}
                <div className="rd-input-area">
                    <button
                        className={`rd-mic-btn ${isListening ? 'listening' : ''}`}
                        onClick={toggleListening}
                        disabled={isTyping || botState === BOT_STATES.DONE}
                        title="Voice Input"
                    >
                        <Mic size={18} />
                    </button>
                    <textarea
                        ref={inputRef}
                        className="rd-input"
                        placeholder={isListening ? "Listening..." : "Describe what you need… (e.g. my fan isn't working)"}
                        value={inputText}
                        onChange={e => setInputText(e.target.value)}
                        onKeyDown={handleKey}
                        rows={1}
                        disabled={isTyping || botState === BOT_STATES.DONE}
                    />
                    <button
                        className="rd-send-btn"
                        onClick={() => sendMessage(inputText)}
                        disabled={!inputText.trim() || isTyping || botState === BOT_STATES.DONE}
                    >
                        <Send size={18} />
                    </button>
                </div>
                <div className="rd-input-hint">
                    Press <kbd>Enter</kbd> to send &nbsp;·&nbsp; <kbd>Shift+Enter</kbd> for new line
                </div>
            </div>

            {/* ── Chat Modal ── */}
            {activeChatReq && (
                <ChatModal
                    isOpen={chatOpen}
                    onClose={() => setChatOpen(false)}
                    requestId={activeChatReq.id}
                    requestTitle={activeChatReq.title}
                    currentUser={user}
                />
            )}
        </div>
    );
}
