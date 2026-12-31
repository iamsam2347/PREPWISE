import React, { useEffect, useRef, useState } from "react";



import { createRoot } from "react-dom/client";



import "./styles.css";







const QUESTION_TIME = 90;







const DIMENSIONS = [



  ["accuracy", "Technical accuracy"],



  ["conceptualUnderstanding", "Conceptual understanding"],



  ["relevance", "Question relevance"],



  ["completeness", "Completeness & depth"],



  ["practicalApplication", "Practical application"],



  ["communication", "Clarity & communication"]



];







function readHistory() {



  try {



const value = JSON.parse(localStorage.getItem("prepwise-history") || "[]");



    return Array.isArray(value) ? value : [];



  } catch {



    return [];



  }



}







function VideoCapturePanel({ questionId, recordingId }) {



const [cameraStream, setCameraStream] = useState(null);



const [cameraError, setCameraError] = useState("");



const [isVideoRecording, setIsVideoRecording] = useState(false);



const [recordings, setRecordings] = useState({});







const previewRef = useRef(null);



const streamRef = useRef(null);



const recorderRef = useRef(null);



const chunksRef = useRef([]);



const recordingUrlsRef = useRef(new Map());







  useEffect(() => {



    if (previewRef.current && cameraStream) {



      previewRef.current.srcObject = cameraStream;



    }







    if (previewRef.current && !cameraStream) {



      previewRef.current.srcObject = null;



    }



  }, [cameraStream]);







  async function enableCamera() {



    setCameraError("");







    if (!navigator.mediaDevices?.getUserMedia) {



      setCameraError(



        "Camera access is unavailable. Open PREPWISE on localhost or through its secure HTTPS address."



      );



      return;



    }







    if (!window.MediaRecorder) {



      setCameraError(



        "This browser does not support local video recording. Try the latest version of Chrome or Edge."



      );



      return;



    }







    try {



const stream = await navigator.mediaDevices.getUserMedia({



        video: {



          width: { ideal: 1280 },



          height: { ideal: 720 },



          facingMode: "user"



        },



        audio: {



          echoCancellation: true,



          noiseSuppression: true,



          autoGainControl: true



        }



      });







      streamRef.current = stream;



      setCameraStream(stream);



      setCameraError("");



    } catch (error) {



const messages = {



        NotAllowedError:



          "Camera or microphone permission was denied. Allow access in your browser settings and try again.",



        NotFoundError:



          "No camera or microphone was found on this device.",



        NotReadableError:



          "Your camera or microphone is already being used by another application. Close that application and retry."



      };







      setCameraError(



        messages[error.name] ||



          "PREPWISE could not access your camera or microphone. Check device permissions and try again."



      );



    }



  }







function disableCamera() {



    if (recorderRef.current?.state === "recording") {



      setCameraError("Stop the current answer recording before turning off the camera.");



      return;



    }







    if (streamRef.current) {



      streamRef.current.getTracks().forEach((track) => track.stop());



    }







    streamRef.current = null;



    setCameraStream(null);



    setCameraError("");



  }







  useEffect(() => {



    if (recordingId !== questionId || !cameraStream) {



      if (recorderRef.current?.state === "recording") {



        recorderRef.current.stop();



      }



      return;



    }







    if (recorderRef.current?.state === "recording") return;







    try {



const supportedTypes = [



        "video/webm;codecs=vp9,opus",



        "video/webm;codecs=vp8,opus",



        "video/webm",



        "video/mp4"



      ];







const mimeType = supportedTypes.find((type) =>



        window.MediaRecorder.isTypeSupported?.(type)



      );







const recorder = mimeType



        ? new MediaRecorder(cameraStream, { mimeType })



        : new MediaRecorder(cameraStream);







const capturedQuestionId = questionId;







      chunksRef.current = [];



      recorderRef.current = recorder;







      recorder.ondataavailable = (event) => {



        if (event.data && event.data.size > 0) {



          chunksRef.current.push(event.data);



        }



      };







      recorder.onerror = () => {



        setCameraError("Video recording encountered an error. Your transcript is still available.");



        setIsVideoRecording(false);



      };







      recorder.onstop = () => {



const blob = new Blob(chunksRef.current, {



          type: recorder.mimeType || "video/webm"



        });







        chunksRef.current = [];







        if (blob.size > 0) {



const url = URL.createObjectURL(blob);



const previousUrl = recordingUrlsRef.current.get(capturedQuestionId);







          if (previousUrl) URL.revokeObjectURL(previousUrl);







          recordingUrlsRef.current.set(capturedQuestionId, url);







          setRecordings((previous) => ({



            ...previous,



            [capturedQuestionId]: {



              url,



              size: blob.size,



              recordedAt: new Date().toISOString()



            }



          }));



        }







        if (recorderRef.current === recorder) {



          recorderRef.current = null;



        }







        setIsVideoRecording(false);



      };







      recorder.start(1000);



      setIsVideoRecording(true);



      setCameraError("");



    } catch (error) {



      recorderRef.current = null;



      setIsVideoRecording(false);



      setCameraError(



        error.message || "PREPWISE could not start video recording in this browser."



      );



    }



  }, [cameraStream, questionId, recordingId]);







  useEffect(() => {



    return () => {



const recorder = recorderRef.current;







      if (recorder && recorder.state !== "inactive") {



        recorder.onstop = null;



        recorder.stop();



      }







      if (streamRef.current) {



        streamRef.current.getTracks().forEach((track) => track.stop());



      }







      recordingUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));



      recordingUrlsRef.current.clear();



    };



  }, []);







const currentRecording = recordings[questionId];







  return (



    <section className="video-capture-panel" aria-label="Video interview recording">



      <div className="video-capture-heading">



        <div>



          <div className="eyebrow">VIDEO INTERVIEW</div>



          <h3>Camera & answer recording</h3>



          <p>



            Enable your camera before answering. When you start speech recording,



            PREPWISE will also capture that answer locally.



          </p>



        </div>







        <span className={`camera-status ${cameraStream ? "camera-status-ready" : ""}`}>



          <span className="camera-status-dot" />



          {isVideoRecording ? "Recording" : cameraStream ? "Camera ready" : "Camera off"}



        </span>



      </div>







      <div className="video-capture-layout">



        <div className="video-preview-frame">



          {cameraStream ? (



            <video



              ref={previewRef}



              className="video-preview"



              autoPlay



              muted



              playsInline



              aria-label="Live webcam preview"



            />



          ) : (



            <div className="video-preview-placeholder">



              <span className="video-camera-symbol">▣</span>



              <strong>Camera preview is off</strong>



              <span>Enable your camera to see yourself here.</span>



            </div>



          )}







          {isVideoRecording && (



            <div className="video-recording-badge">



              <span className="recording-dot" />



              VIDEO RECORDING



            </div>



          )}



        </div>







        <div className="video-capture-controls">



          <div className="video-capture-control-copy">



            <strong>{cameraStream ? "Your camera is ready" : "Camera access is optional"}</strong>



            <span>



              {cameraStream



                ? "Start your spoken answer using the existing recording control. Video capture will start and stop with it."



                : "Your existing text and speech interview works without enabling video."}



            </span>



          </div>







          {cameraStream ? (



            <button



              type="button"



              className="voice-button video-camera-button"



              onClick={disableCamera}



              disabled={isVideoRecording}



            >



              Turn off camera



            </button>



          ) : (



            <button



              type="button"



              className="voice-button record-button video-camera-button"



              onClick={enableCamera}



            >



              Enable camera & microphone



            </button>



          )}







          {cameraError && (



            <p className="video-capture-error" role="alert">



              {cameraError}



            </p>



          )}



        </div>



      </div>







      {currentRecording && (



        <div className="video-playback-section">



          <div className="video-playback-heading">



            <strong>Recorded answer for question {questionId}</strong>



            <span>{(currentRecording.size / (1024 * 1024)).toFixed(1)} MB</span>



          </div>







          <video



            className="video-playback"



            src={currentRecording.url}



            controls



            playsInline



          />



        </div>



      )}







      <p className="video-privacy-note">



        Privacy: camera and microphone access starts only after you enable them.



        Video clips stay in this browser session, are not uploaded to the PREPWISE



        server, and are cleared when you leave the interview.



      </p>



    </section>



  );



}







function App() {



const [role, setRole] = useState("Software Engineer");



const [difficulty, setDifficulty] = useState("Intermediate");



const [interviewType, setInterviewType] = useState("Technical");



const [questionCount, setQuestionCount] = useState(5);



const [jobDescription, setJobDescription] = useState("");



const [skillsInput, setSkillsInput] = useState("");



const [questions, setQuestions] = useState([]);



const [answers, setAnswers] = useState({});



const [results, setResults] = useState(null);



const [loading, setLoading] = useState(false);



const [error, setError] = useState("");



const [step, setStep] = useState("setup");



const [history, setHistory] = useState(readHistory);







const [currentIndex, setCurrentIndex] = useState(0);



const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);



const [timerActive, setTimerActive] = useState(false);



const [recordingId, setRecordingId] = useState(null);



const [voiceMessage, setVoiceMessage] = useState("");



const audioRecorderRef = useRef(null);



const audioStreamRef = useRef(null);



const audioChunksRef = useRef([]);



const currentQuestion = questions[currentIndex];







const currentAnswer = currentQuestion



    ? answers[currentQuestion.id] || ""



    : "";







const completedCount = questions.filter(



    (q) => (answers[q.id] || "").trim()



  ).length;







  useEffect(() => {
    return () => {
      const recorder = audioRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);



  // The timer only runs while the candidate is actively recording.



  useEffect(() => {
    if (step !== "interview" || !timerActive || timeLeft <= 0) return;

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          setTimerActive(false);
          if (audioRecorderRef.current?.state === "recording") {
            audioRecorderRef.current.stop();
          }
          setRecordingId(null);
          setVoiceMessage("Time is up. Transcribing your recorded answer...");
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step, timerActive, timeLeft]);



function updateAnswer(questionId, value) {



    setAnswers((previous) => ({



      ...previous,



      [questionId]: value



    }));



  }







function stopRecording() {

    setTimerActive(false);

    const recorder = audioRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      setRecordingId(null);
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }

  }




function speakQuestion(question) {



    if (!("speechSynthesis" in window)) {



      setVoiceMessage("Text-to-speech is not supported in this browser.");



      return;



    }







    window.speechSynthesis.cancel();







const utterance = new SpeechSynthesisUtterance(question);



    utterance.lang = "en-IN";



    utterance.rate = 0.9;



    utterance.pitch = 1;







    utterance.onend = () => {



      setVoiceMessage("Question finished. Start recording when you're ready.");



    };







    utterance.onerror = () => {



      setVoiceMessage("Unable to read the question aloud.");



    };







    window.speechSynthesis.speak(utterance);



    setVoiceMessage("PREPWISE is reading the question.");



  }







async function startRecording(replaceAnswer = false) {

    if (!currentQuestion) return;

    if (timeLeft <= 0) {
      setVoiceMessage("Your response time has expired.");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setVoiceMessage("Audio recording is not supported in this browser. Please type your answer.");
      return;
    }

    if ("speechSynthesis" in window) window.speechSynthesis.cancel();

    const questionId = currentQuestion.id;
    if (replaceAnswer) updateAnswer(questionId, "");

    setError("");
    setVoiceMessage("Recording your answer. Transcription will appear when you stop.");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      audioStreamRef.current = stream;

      const supportedTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/aac"
      ];
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported?.(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      recorder.onerror = () => {
        setTimerActive(false);
        setRecordingId(null);
        setVoiceMessage("Audio recording failed. Please try again or type your answer.");
      };

      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm"
        });
        audioChunksRef.current = [];
        audioRecorderRef.current = null;
        stream.getTracks().forEach((track) => track.stop());
        if (audioStreamRef.current === stream) audioStreamRef.current = null;
        setRecordingId(null);

        if (!blob.size) {
          setVoiceMessage("No audio was captured. Please try again or type your answer.");
          return;
        }

        setVoiceMessage("Transcribing your answer...");
        try {
          const formData = new FormData();
          const extension = blob.type.includes("mp4") || blob.type.includes("aac") ? "m4a" : "webm";
          formData.append("audio", blob, `prepwise-answer.${extension}`);
          const response = await fetch("/api/transcribe", {
            method: "POST",
            body: formData
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || "Transcription failed.");
          }
          const transcript = (data.transcript || "").trim();
          if (transcript) {
            updateAnswer(questionId, replaceAnswer ? transcript : [answers[questionId], transcript].filter(Boolean).join(" "));
            setVoiceMessage("Transcription complete. Review and edit your answer before continuing.");
          } else {
            setVoiceMessage("No speech was detected. Try recording again or type your answer.");
          }
        } catch (transcriptionError) {
          setVoiceMessage(transcriptionError.message || "Could not transcribe audio. You can type your answer.");
        }
      };

      audioChunksRef.current = [];
      audioRecorderRef.current = recorder;
      recorder.start(1000);
      setRecordingId(questionId);
      setTimerActive(true);

    } catch (recordingError) {
      audioRecorderRef.current = null;
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      setRecordingId(null);
      setTimerActive(false);
      if (recordingError.name === "NotAllowedError") {
        setVoiceMessage("Microphone permission denied. Allow microphone access in your browser settings.");
      } else {
        setVoiceMessage(recordingError.message || "Could not start microphone recording. Please try again.");
      }
    }

  }




function moveToQuestion(nextIndex) {



    if (nextIndex < 0 || nextIndex >= questions.length) return;







    stopRecording();







    if ("speechSynthesis" in window) {



      window.speechSynthesis.cancel();



    }







    setCurrentIndex(nextIndex);



    setTimeLeft(QUESTION_TIME);



    setTimerActive(false);



    setVoiceMessage("");







const nextQuestion = questions[nextIndex];







    if (nextQuestion && "speechSynthesis" in window) {



      window.setTimeout(() => {



        speakQuestion(nextQuestion.question);



      }, 250);



    }



  }







  async function generateInterview() {



    setLoading(true);



    setError("");







    if (!role.trim()) {



      setError("Please enter a target job role.");



      setLoading(false);



      return;



    }







    try {



const response = await fetch("/api/generate-questions", {



        method: "POST",



        headers: { "Content-Type": "application/json" },



        body: JSON.stringify({



          role,



          difficulty,



          interviewType,



          count: Number(questionCount),



          jobDescription,



          skills: skillsInput



            .split(",")



            .map((skill) => skill.trim())



            .filter(Boolean)



        })



      });







const data = await response.json();







      if (!response.ok) {



        throw new Error(data.error || "Could not generate questions.");



      }







      if (!Array.isArray(data.questions) || data.questions.length === 0) {



        throw new Error("The server returned no interview questions.");



      }







      setQuestions(data.questions);



      setAnswers({});



      setResults(null);



      setCurrentIndex(0);



      setTimeLeft(QUESTION_TIME);



      setTimerActive(false);



      setRecordingId(null);



      setVoiceMessage("");



      setStep("interview");







      if ("speechSynthesis" in window) {



        window.setTimeout(() => {



          speakQuestion(data.questions[0].question);



        }, 350);



      }



    } catch (err) {



      setError(err.message || "Unable to connect to PREPWISE.");



    } finally {



      setLoading(false);



    }



  }







  async function submitInterview() {



    if (recordingId !== null) {



      setError("Stop recording before submitting.");



      return;



    }







const unanswered = questions.filter(



      (q) => !(answers[q.id] || "").trim()



    );







    if (unanswered.length > 0) {



      setError(



        `${unanswered.length} question(s) remain unanswered. Please complete all questions.`



      );



      return;



    }







    setLoading(true);



    setError("");







    try {



const payload = questions.map((q) => ({



        questionId: q.id,



        question: q.question,



        answer: answers[q.id]



      }));







const response = await fetch("/api/evaluate", {



        method: "POST",



        headers: { "Content-Type": "application/json" },



        body: JSON.stringify({ answers: payload, role, difficulty, interviewType })



      });







const data = await response.json();







      if (!response.ok) {



        throw new Error(data.error || "Evaluation failed.");



      }







      if (!Array.isArray(data.results)) {



        throw new Error("The evaluator returned an invalid report.");



      }







      setResults(data);







const newSession = {



        role,



        difficulty,



        interviewType,



        totalScore: Number(data.totalScore || 0),



        maxScore: Number(data.maxScore || questions.length * 5),



        averageScore: Number(data.averageScore || 0),



        date: data.completedAt || new Date().toISOString(),



        totalQuestions: data.totalQuestions || data.results.length,



        evaluationMode: data.evaluationMode || "AI evaluation",



        results: data.results



      };







const updatedHistory = [newSession, ...readHistory()].slice(0, 50);







      localStorage.setItem(



        "prepwise-history",



        JSON.stringify(updatedHistory)



      );







      setHistory(updatedHistory);



      setStep("results");



    } catch (err) {



      setError(err.message || "Unable to evaluate your answers.");



    } finally {



      setLoading(false);



    }



  }







function restart() {



    stopRecording();







    if ("speechSynthesis" in window) {



      window.speechSynthesis.cancel();



    }







    setQuestions([]);



    setAnswers({});



    setResults(null);



    setError("");



    setVoiceMessage("");



    setRecordingId(null);



    setCurrentIndex(0);



    setTimeLeft(QUESTION_TIME);



    setTimerActive(false);



    setStep("setup");



    setHistory(readHistory());



  }







function formatTime(seconds) {



const minutes = Math.floor(seconds / 60);



const remainingSeconds = seconds % 60;







    return `${String(minutes).padStart(2, "0")}:${String(



      remainingSeconds



    ).padStart(2, "0")}`;



  }







const averageScore = history.length



    ? history.reduce((sum, item) => sum + Number(item.averageScore || 0), 0) /



      history.length



    : 0;







const personalBest = history.length



    ? Math.max(...history.map((item) => Number(item.averageScore || 0)))



    : 0;







const latestSession = history[0];







  return (



    <div className="app-shell">



      <header className="topbar">



        <div className="brand">



          <div className="brand-icon">P</div>



          <span>PREPWISE</span>



        </div>







        <nav className="product-nav" aria-label="Main navigation">



          <button



            className={step === "setup" ? "product-nav-link active" : "product-nav-link"}



            onClick={() => setStep("setup")}



          >



            Workspace



          </button>







          <button



            className={step === "analytics" ? "product-nav-link active" : "product-nav-link"}



            onClick={() => setStep("analytics")}



          >



            Analytics



          </button>



        </nav>







        <div className="topbar-right">



          <span className="status-dot"></span>



          AI interview practice



        </div>



      </header>







      <main className="container">



        {step === "setup" && (



          <>



            <section className="hero">



              <div className="eyebrow">YOUR CAREER. YOUR PREPARATION.</div>



              <h1>



                Prepare with purpose.<br />



                <span>Perform with confidence.</span>



              </h1>



              <p>



                Practice structured interviews, strengthen your answers,



                and discover opportunities to improve through AI-powered



                performance evaluation.



              </p>



            </section>







            <section className="dashboard-overview">



              <div className="dashboard-heading">



                <div>



                  <div className="eyebrow">YOUR PERFORMANCE AT A GLANCE</div>



                  <h2>Practice dashboard</h2>



                  <p>Insights from completed sessions saved in this browser.</p>



                </div>







                <button className="dashboard-link" onClick={() => setStep("analytics")}>



                  View analytics →



                </button>



              </div>







              <DashboardMetrics history={history} />



            </section>







            <section className="dashboard-feature">



              <div className="feature-copy">



                <span className="eyebrow">YOUR NEXT INTERVIEW STARTS HERE</span>



                <h2>Turn preparation into performance.</h2>



                <p>



                  Practice role-specific questions, answer naturally,



                  and receive structured AI feedback to improve your next attempt.



                </p>



              </div>







              <div className="feature-art" aria-hidden="true">



                <div className="feature-orbit orbit-one"></div>



                <div className="feature-orbit orbit-two"></div>



                <div className="feature-core">✦</div>



                <div className="feature-chip chip-one">AI feedback</div>



                <div className="feature-chip chip-two">Voice practice</div>



              </div>



            </section>







            <section className="panel setup-panel">



              <div className="section-heading">



                <div>



                  <div className="eyebrow">GET STARTED</div>



                  <h2>Build your interview</h2>



                  <p>Configure a role-specific interview and let AI build your question set.</p>



                </div>







                <div className="step-label">01 / 03</div>



              </div>







              <div className="field">



                <label htmlFor="role">TARGET ROLE</label>



                <input



                  id="role"



                  type="text"



                  value={role}



                  onChange={(e) => setRole(e.target.value)}



                  placeholder="e.g. Backend Developer"



                  maxLength={150}



                />



              </div>







              <div className="field">



                <label htmlFor="difficulty">DIFFICULTY LEVEL</label>



                <select



                  id="difficulty"



                  value={difficulty}



                  onChange={(e) => setDifficulty(e.target.value)}



                >



                  <option>Beginner</option>



                  <option>Intermediate</option>



                  <option>Advanced</option>



                </select>



              </div>







              <div className="field">



                <label htmlFor="interviewType">INTERVIEW TYPE</label>



                <select



                  id="interviewType"



                  value={interviewType}



                  onChange={(e) => setInterviewType(e.target.value)}



                >



                  <option value="Technical">Technical</option>



                  <option value="Behavioural">Behavioural</option>



                  <option value="Mixed">Mixed</option>



                </select>



              </div>







              <div className="field">



                <label htmlFor="questionCount">NUMBER OF QUESTIONS</label>



                <select



                  id="questionCount"



                  value={questionCount}



                  onChange={(e) => setQuestionCount(Number(e.target.value))}



                >



                  <option value={3}>3 questions</option>



                  <option value={5}>5 questions</option>



                  <option value={7}>7 questions</option>



                  <option value={10}>10 questions</option>



                </select>







                <small>Each question is worth 5 marks. Maximum 10 questions.</small>



              </div>







              <div className="field">



                <label htmlFor="skillsInput">RELEVANT SKILLS (OPTIONAL)</label>



                <input



                  id="skillsInput"



                  type="text"



                  value={skillsInput}



                  onChange={(e) => setSkillsInput(e.target.value)}



                  placeholder="e.g. Python, SQL, REST APIs"



                />



              </div>







              <div className="field">



                <label htmlFor="jobDescription">JOB DESCRIPTION (OPTIONAL)</label>



                <textarea



                  id="jobDescription"



                  rows={4}



                  value={jobDescription}



                  onChange={(e) => setJobDescription(e.target.value)}



                  placeholder="Paste the job description to tailor your interview..."



                  maxLength={5000}



                />



              </div>







              <div className="info-strip">



                <div className="info-item">



                  <strong>{String(questionCount).padStart(2, "0")}</strong>



                  <span>Questions</span>



                </div>







                <div className="info-item">



                  <strong>90s</strong>



                  <span>Speaking time</span>



                </div>







                <div className="info-item">



                  <strong>{questionCount * 5}</strong>



                  <span>Maximum marks</span>



                </div>



              </div>







              <button



                className="primary-button"



                onClick={generateInterview}



                disabled={loading}



              >



                {loading ? "Preparing interview..." : "Start interview →"}



              </button>



            </section>







            <section className="history-section">



              <div className="section-heading">



                <div>



                  <div className="eyebrow">YOUR PRACTICE ACTIVITY</div>



                  <h2>Recent sessions</h2>



                </div>



              </div>







              {history.length === 0 ? (



                <div className="analytics-note">



                  Your completed interviews will appear here.



                </div>



              ) : (



                history.slice(0, 5).map((item, index) => (



                  <div className="history-row" key={`${item.date}-${index}`}>



                    <div>



                      <strong>{item.role}</strong>



                      <span>



                        {item.difficulty} ·{" "}



                        {new Date(item.date).toLocaleDateString()}



                      </span>



                    </div>







                    <strong>



                      {item.maxScore



                        ? `${Number(item.totalScore || 0).toFixed(1)}/${item.maxScore}`



                        : `${Number(item.averageScore || 0).toFixed(1)}/10`}



                    </strong>



                  </div>



                ))



              )}



            </section>



          </>



        )}







        {step === "analytics" && (



          <AnalyticsView history={history} onStart={() => setStep("setup")} />



        )}







        {error && <div className="error-message">{error}</div>}







        {step === "interview" && currentQuestion && (



          <section className="panel">



            <div className="section-heading">



              <div>



                <div className="eyebrow">INTERVIEW IN PROGRESS</div>



                <h2>{role}</h2>



                <p>



                  {difficulty} · {interviewType} · {questions.length} questions · {questions.length * 5} marks



                </p>



              </div>







              <div className="step-label">02 / 03</div>



            </div>







            <div className="interview-overview">



              <div className="overview-item">



                <span>QUESTION</span>



                <strong>



                  {String(currentIndex + 1).padStart(2, "0")} /{" "}



                  {String(questions.length).padStart(2, "0")}



                </strong>



              </div>







              <div className={`timer-card ${timeLeft <= 15 ? "timer-warning" : ""}`}>



                <span>{timerActive ? "SPEAKING TIME" : "TIME AVAILABLE"}</span>



                <strong>{formatTime(timeLeft)}</strong>



              </div>







              <div className="overview-item">



                <span>COMPLETED</span>



                <strong>{completedCount} / {questions.length}</strong>



              </div>



            </div>







            <div className="progress-track">



              <div



                className="progress-fill"



                style={{



                  width: `${((currentIndex + 1) / questions.length) * 100}%`



                }}



              />



            </div>







            <VideoCapturePanel



              questionId={currentQuestion.id}



              recordingId={recordingId}



            />







            <div className="question-card active-question">



              <div className="question-number">



                QUESTION {String(currentIndex + 1).padStart(2, "0")}



              </div>







              <h3>{currentQuestion.question}</h3>







              <div className="voice-controls">



                <button



                  type="button"



                  className="voice-button"



                  onClick={() => speakQuestion(currentQuestion.question)}



                >



                  🔊 Hear question



                </button>







                {recordingId === currentQuestion.id ? (



                  <button



                    type="button"



                    className="voice-button stop-recording"



                    onClick={stopRecording}



                  >



                    ■ Stop recording



                  </button>



                ) : (



                  <button



                    type="button"



                    className="voice-button record-button"



                    onClick={() => startRecording(false)}



                    disabled={timeLeft === 0 || recordingId !== null}



                  >



                    ● Start recording



                  </button>



                )}







                <button



                  type="button"



                  className="voice-button"



                  onClick={() => startRecording(true)}



                  disabled={timeLeft === 0 || recordingId !== null}



                >



                  ↻ Re-record answer



                </button>



              </div>







              {recordingId === currentQuestion.id && (



                <div className="recording-indicator">



                  <span className="recording-dot"></span>



                  Recording... Your speaking timer is running.



                </div>



              )}







              <label className="transcript-label">



                YOUR ANSWER / TRANSCRIPT



              </label>







              <textarea



                rows="7"



                placeholder="Your transcribed answer will appear here after you stop recording. You can also type or edit your answer..."



                value={currentAnswer}



                onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}



              />







              <div className="answer-meta">



                <span>



                  {currentAnswer.trim()



                    ? currentAnswer.trim().split(/\s+/).length



                    : 0}{" "}



                  words



                </span>







                <span>



                  {currentAnswer.trim() ? "Answer saved in session" : "No answer yet"}



                </span>



              </div>







              <p className="transcript-note">



                Your speaking timer pauses when recording stops. Review the



                transcript, correct errors, or re-record before continuing.



              </p>







              {voiceMessage && (



                <div className="voice-message" role="status">



                  {voiceMessage}



                </div>



              )}







              {timeLeft === 0 && (



                <div className="timer-expired-message">



                  Your speaking time has ended. Your transcript is preserved



                  and can still be edited.



                </div>



              )}



            </div>







            <div className="question-navigation">



              <button



                type="button"



                className="secondary-button"



                onClick={() => moveToQuestion(currentIndex - 1)}



                disabled={currentIndex === 0 || recordingId !== null}



              >



                ← Previous



              </button>







              {currentIndex < questions.length - 1 ? (



                <button



                  type="button"



                  className="primary-button navigation-next"



                  onClick={() => moveToQuestion(currentIndex + 1)}



                  disabled={recordingId !== null}



                >



                  Next question →



                </button>



              ) : (



                <button



                  type="button"



                  className="primary-button navigation-next"



                  onClick={submitInterview}



                  disabled={loading || recordingId !== null}



                >



                  {loading ? "AI is evaluating..." : "Submit interview →"}



                </button>



              )}



            </div>







            <p className="navigation-hint">



              Your answers are preserved when navigating. You must answer all



              questions before submitting.



            </p>



          </section>



        )}







        {step === "results" && results && (



          <ResultsView results={results} onRestart={restart} />



        )}







        <footer className="footer">



          <span>PREPWISE</span>



          <span>Interview practice, built for progress.</span>



        </footer>



      </main>



    </div>



  );



}







function DashboardMetrics({ history }) {



const sessions = history.length;







const average = sessions



    ? `${(



        history.reduce((sum, item) => sum + Number(item.averageScore || 0), 0) /



        sessions



      ).toFixed(1)}/10`



    : "—";







const best = sessions



    ? `${Math.max(...history.map((item) => Number(item.averageScore || 0))).toFixed(1)}/10`



    : "—";







const latest = history[0];







  return (



    <div className="dashboard-metrics">



      <MetricCard



        label="COMPLETED SESSIONS"



        value={sessions}



        detail="Saved practice sessions"



        icon="✦"



      />







      <MetricCard



        label="AVERAGE SCORE"



        value={average}



        detail="Across saved sessions"



        icon="◉"



      />







      <MetricCard



        label="PERSONAL BEST"



        value={best}



        detail="Highest session score"



        icon="↗"



      />







      <MetricCard



        label="LATEST SESSION"



        value={latest ? `${Number(latest.averageScore || 0).toFixed(1)}/10` : "—"}



        detail={latest?.role || "No session yet"}



        icon="◷"



      />



    </div>



  );



}







function MetricCard({ label, value, detail, icon }) {



  return (



    <article className="metric-card">



      <div className="metric-card-top">



        <span>{label}</span>



        <i>{icon}</i>



      </div>







      <strong>{value}</strong>



      <small>{detail}</small>



    </article>



  );



}







function AnalyticsView({ history, onStart }) {



const sorted = [...history].slice(0, 10).reverse();







const scores = sorted.map((item) =>



    Math.max(0, Math.min(10, Number(item.averageScore || 0)))



  );







const average = scores.length



    ? scores.reduce((sum, score) => sum + score, 0) / scores.length



    : 0;







const best = scores.length ? Math.max(...scores) : 0;







const totalAnswers = history.reduce(



    (sum, session) =>



      sum + Number(session.totalQuestions || session.results?.length || 0),



    0



  );







const chartPoints = scores



    .map((score, index) => {



const x = scores.length === 1 ? 250 : 35 + (index * 430) / (scores.length - 1);



const y = 155 - score * 12;



      return `${x},${y}`;



    })



    .join(" ");







const dimensionAverages = DIMENSIONS.map(([key, label]) => {



const values = history.flatMap((session) =>



      (session.results || [])



        .map((item) => item.dimensionScores?.[key])



        .filter((value) => value !== null && value !== undefined && Number.isFinite(Number(value)))



        .map(Number)



    );







    return {



      label,



      score: values.length



        ? values.reduce((sum, value) => sum + value, 0) / values.length



        : null



    };



  });







  return (



    <section className="analytics-page">



      <div className="analytics-hero">



        <div>



          <div className="eyebrow">PREPWISE INSIGHTS</div>



          <h1>Your progress, <span>made visible.</span></h1>



          <p>



            A clear view of your interview practice, performance trends



            and opportunities to improve.



          </p>







          <button className="primary-button analytics-start" onClick={onStart}>



            Start a new interview →



          </button>



        </div>







        <div className="analytics-illustration" aria-hidden="true">



          <div className="analytics-orbit"></div>



          <div className="analytics-orbit orbit-small"></div>



          <div className="analytics-visual-card">



            <span>PERFORMANCE INDEX</span>



            <b>{history.length ? `${Math.round(average * 10)}%` : "—"}</b>



            <div className="visual-bars">



              <i /><i /><i /><i /><i /><i /><i />



            </div>



          </div>



        </div>



      </div>







      {history.length === 0 ? (



        <div className="analytics-empty">



          <div className="empty-graphic">✦</div>



          <h2>Your analytics start with your first interview.</h2>



          <p>



            Complete a practice session to see score trends, personal



            bests and competency-level performance.



          </p>







          <button className="primary-button" onClick={onStart}>



            Start an interview →



          </button>



        </div>



      ) : (



        <>



          <DashboardMetrics history={history} />







          <div className="analytics-grid">



            <article className="analytics-panel trend-panel">



              <div className="analytics-panel-heading">



                <div>



                  <span className="section-kicker">SCORE PROGRESSION</span>



                  <h2>Session trend</h2>



                  <p>Recent {scores.length} saved sessions · scores out of 10</p>



                </div>







                <strong>{average.toFixed(1)}<small>/10 avg.</small></strong>



              </div>







              <div className="chart-wrap">



                <svg



                  viewBox="0 0 500 190"



                  role="img"



                  aria-label="Line chart showing interview scores across saved sessions"



                >



                  <defs>



                    <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">



                      <stop offset="0%" stopColor="#8b9bff" stopOpacity=".30" />



                      <stop offset="100%" stopColor="#8b9bff" stopOpacity="0" />



                    </linearGradient>



                  </defs>







                  {[30, 90, 150].map((y) => (



                    <line



                      key={y}



                      x1="25"



                      x2="475"



                      y1={y}



                      y2={y}



                      stroke="rgba(148,163,184,.13)"



                      strokeDasharray="4 5"



                    />



                  ))}







                  {scores.length > 1 && (



                    <path



                      d={`M ${chartPoints.replaceAll(" ", " L ")} L 465 170 L 35 170 Z`}



                      fill="url(#trendFill)"



                    />



                  )}







                  {scores.length > 0 && (



                    <polyline



                      points={chartPoints}



                      fill="none"



                      stroke="#8b9bff"



                      strokeWidth="3"



                      strokeLinecap="round"



                      strokeLinejoin="round"



                    />



                  )}







                  {scores.map((score, index) => {



const x = scores.length === 1



                      ? 250



                      : 35 + (index * 430) / (scores.length - 1);







const y = 150 - score * 12;







                    return (



                      <g key={index}>



                        <circle



                          cx={x}



                          cy={y}



                          r="5"



                          fill="#111a2e"



                          stroke="#a9b4ff"



                          strokeWidth="3"



                        />







                        <text



                          x={x}



                          y="184"



                          textAnchor="middle"



                          fill="#8290a9"



                          fontSize="10"



                        >



                          {index + 1}



                        </text>



                      </g>



                    );



                  })}







                  <text x="4" y="32" fill="#8290a9" fontSize="10">10</text>



                  <text x="8" y="92" fill="#8290a9" fontSize="10">5</text>



                  <text x="8" y="153" fill="#8290a9" fontSize="10">0</text>



                </svg>



              </div>



            </article>







            <article className="analytics-panel best-panel">



              <span className="section-kicker">PERSONAL BEST</span>



              <div className="best-score">



                {best.toFixed(1)}<small>/10</small>



              </div>



              <p>Your highest recorded interview score.</p>



              <div className="best-track">



                <span style={{ width: `${best * 10}%` }} />



              </div>







              <small>{history.length} sessions included</small>



            </article>







            <article className="analytics-panel question-panel">



              <span className="section-kicker">COMPETENCY BREAKDOWN</span>



              <h2>Six dimensions of performance</h2>



              <p>



                Average rubric scores from saved AI evaluations.



                Sessions without dimension data are excluded.



              </p>







              {dimensionAverages.some((item) => item.score !== null) ? (



                dimensionAverages



                  .filter((item) => item.score !== null)



                  .map((item) => (



                    <div className="question-average" key={item.label}>



                      <div>



                        <span>{item.label}</span>



                        <b>{item.score.toFixed(1)}/10</b>



                      </div>







                      <div className="question-average-track">



                        <span style={{ width: `${item.score * 10}%` }} />



                      </div>



                    </div>



                  ))



              ) : (



                <div className="analytics-note">



                  Your next compatible AI evaluation will populate this



                  breakdown. Older sessions may not contain dimension scores.



                </div>



              )}



            </article>







            <article className="analytics-panel insight-panel">



              <span className="section-kicker">PRACTICE INSIGHTS</span>



              <h2>Consistency creates progress.</h2>







              <div className="insight-row">



                <span className="insight-icon">◷</span>



                <div>



                  <b>{totalAnswers} answers evaluated</b>



                  <small>Total responses across saved sessions.</small>



                </div>



              </div>







              <div className="insight-row">



                <span className="insight-icon">✦</span>



                <div>



                  <b>{new Set(history.map((item) => item.role)).size} role categories practised</b>



                  <small>Variety helps you prepare for different interview formats.</small>



                </div>



              </div>







              <div className="analytics-note">



                Analytics are calculated locally from your saved browser



                history. They are not synced across devices.



              </div>



            </article>



          </div>







          <div className="analytics-footnote">



            Scores are AI-generated coaching estimates, not validated



            hiring assessments. Trends compare saved session scores.



          </div>



        </>



      )}



    </section>



  );



}







function ResultsView({ results, onRestart }) {



const dimensions = DIMENSIONS.map(([key, label]) => {



const values = (results.results || [])



      .map((item) => item.dimensionScores?.[key])



      .filter((value) => value !== null && value !== undefined && Number.isFinite(Number(value)))



      .map(Number);







    return {



      key,



      label,



      score: values.length



        ? values.reduce((sum, value) => sum + value, 0) / values.length



        : null



    };



  });







  return (



    <section className="panel results-panel">



      <div className="section-heading">



        <div>



          <div className="eyebrow">SESSION COMPLETE</div>



          <h2>Your performance report</h2>



          <p>AI-powered assessment of your interview responses.</p>



        </div>







        <div className="step-label">03 / 03</div>



      </div>







      <div className="score-card">



        <div className="score-label">OVERALL INTERVIEW SCORE</div>







        <div className="score-number">



          {Number(results.totalScore || 0).toFixed(1)}



          <span>/{results.maxScore || (results.totalQuestions || results.results?.length || 0) * 5}</span>



        </div>







        <p>



          Total marks across {results.totalQuestions || results.results?.length || 0} evaluated



          responses. Average performance: {Number(results.averageScore || 0).toFixed(1)}/10



          ({Number(results.percentage || 0).toFixed(0)}%).



        </p>



      </div>







      {results.overallSummary && (



        <div className="summary-card">



          <div className="eyebrow">AI PERFORMANCE SUMMARY</div>



          <p>{results.overallSummary}</p>



        </div>



      )}







      {dimensions.some((item) => item.score !== null) && (



        <div className="analytics-panel question-panel">



          <span className="section-kicker">COMPETENCY PROFILE</span>



          <h2>Your six performance dimensions</h2>







          {dimensions



            .filter((item) => item.score !== null)



            .map((item) => (



              <div className="question-average" key={item.key}>



                <div>



                  <span>{item.label}</span>



                  <b>{item.score.toFixed(1)}/10</b>



                </div>







                <div className="question-average-track">



                  <span style={{ width: `${item.score * 10}%` }} />



                </div>



              </div>



            ))}



        </div>



      )}







      {(results.results || []).map((item, index) => (



        <div className="result-card" key={item.questionId || index}>



          <div className="result-top">



            <span>QUESTION {String(index + 1).padStart(2, "0")}</span>



            <strong>{Number(item.score).toFixed(1)}/5</strong>



          </div>







          <h3>{item.question}</h3>







          <div className="submitted-answer">



            <span>YOUR ANSWER</span>



            <p>{item.answer}</p>



          </div>







          {item.dimensionScores && (



            <div className="question-dimensions">



              {DIMENSIONS.filter(([key]) => item.dimensionScores[key] !== undefined)



                .map(([key, label]) => (



                  <div className="question-average" key={key}>



                    <div>



                      <span>{label}</span>



                      <b>{item.dimensionScores[key]}/10</b>



                    </div>







                    <div className="question-average-track">



                      <span style={{ width: `${Number(item.dimensionScores[key]) * 10}%` }} />



                    </div>



                  </div>



                ))}



            </div>



          )}







          <div className="feedback-block">



            <strong>Strengths</strong>



            <ul>



              {(item.strengths || []).map((text, i) => (



                <li key={i}>{text}</li>



              ))}



            </ul>



          </div>







          <div className="feedback-block improvements">



            <strong>Areas to improve</strong>



            <ul>



              {(item.improvements || []).map((text, i) => (



                <li key={i}>{text}</li>



              ))}



            </ul>



          </div>







          {item.feedback && (



            <div className="ai-feedback">



              <strong>AI evaluator feedback</strong>



              <p>{item.feedback}</p>



            </div>



          )}







          {item.idealAnswer && (



            <div className="ideal-answer">



              <strong>Example of a strong answer</strong>



              <p>{item.idealAnswer}</p>



            </div>



          )}



        </div>



      ))}







      <div className="evaluation-disclaimer">



        AI-generated scores are advisory coaching estimates and are not



        validated hiring assessments.



      </div>







      <button className="primary-button" onClick={onRestart}>



        Start another interview →



      </button>







      <button



        className="secondary-button report-print-button"



        onClick={() => window.print()}



      >



        Print / Save report as PDF



      </button>



    </section>



  );



}







createRoot(document.getElementById("root")).render(<App />);