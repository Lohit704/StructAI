/* StructAI – prompt.js (frontend logic). No API keys live here: the browser only talks to /api/analyze. */
(() => {
  'use strict';

  // ---------------------------------------------------------------------
  // Constants
  // ---------------------------------------------------------------------
  const MAX_TEXT = 8000;
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const REQUEST_TIMEOUT_MS = 100000;

  // Sample INPUTS only (never sample outputs). Every analysis is a live Gemini call.
  const SAMPLES = {
    general: [
      { label: 'Water supply cut', text: "Hi, our colony (about 60 families, near the old market, Ward 12) hasn't had tap water since Friday morning. The municipal tanker came once on Saturday but only filled half of the families. There are 9 elderly people and some infants here. Some people are buying bottled water at triple the price. I called the helpline twice, they said 'complaint registered' but gave no number. A pipeline was dug up near the metro construction last week, I think that's the cause but I'm not sure. I need to know what to do and who to write to." },
      { label: 'Suspicious KYC SMS', text: "Got an SMS saying: 'Your bank account will be blocked today. Update KYC immediately at http://secure-kyc-update.example/login or call 98XXXXXXXX'. I already clicked the link and typed my card number, but I stopped before the OTP step. It was around 20 minutes ago. What should I do right now?" },
      { label: 'Unclear pension letter', text: "My father is 72 and received a letter saying his pension 'will be suspended unless life certificate is submitted by the 30th'. The letter has no date, the sender's name is smudged, and there's a phone number we can't verify. He doesn't use a smartphone and lives in a village about 40 km from the nearest bank branch. We don't know if the letter is genuine or which documents to carry." }
    ],
    medical: [
      { label: 'Messy prescription', text: "Prescription (handwriting unclear), my best reading: 'Tab Metfrmin 500 mg 1-0-1 after food x 30d; Tab Atorva 10(?) mg 0-0-1; Tab Pan-D 40 1-0-0 before breakfast; ? Amlodpin 5 once daily; Review after 1 month, repeat HbA1c.' I can't read the second line properly and don't know what each medicine is for. I also take an over-the-counter ibuprofen for knee pain on most days. (Attach a photo of the prescription below if you have one.)" },
      { label: 'Symptoms & history', text: "I'm 54. For the last 10 days I've felt very tired, I'm thirsty all the time, and I wake up 3-4 times at night to urinate. I've lost about 4 kg without trying. Last week my vision was blurry a couple of times. My mother had diabetes. I had a typhoid treatment with antibiotics two years ago. Today I felt dizzy once when standing up. No chest pain. I don't take any regular medicines." },
      { label: 'Lab report values', text: "Lab report: Hemoglobin 10.2 g/dL (ref 13.0-17.0), WBC 11,800 /uL (4,000-11,000), Platelets 150,000 (150k-410k), Fasting glucose 118 mg/dL (70-99), HbA1c 6.1 %, Creatinine 1.4 mg/dL (0.7-1.3), LDL 162 mg/dL (<100), TSH 'H 5.8' (0.4-4.0) uIU/mL. The Vitamin D value is smudged, it looks like '1?' ng/mL. Please explain this to me in simple terms and tell me what to ask my doctor." }
    ],
    traffic: [
      { label: 'Accident, vague location', text: "Just saw a car and a motorbike collide near the flyover after the petrol pump. I think it's on the main highway towards the airport but I'm not sure of the exact spot. The biker is lying on the road and isn't moving much. The car driver is outside the car and looks shaken. Traffic is slowing in the left lane. It's getting dark and there are no streetlights here. I'm in a bus and can't get off." },
      { label: 'Fallen tree jam', text: "A big neem tree fell across both lanes of Station Road, near School Gate 2, about 20 minutes ago after the rain. Two autos and a bus are stuck behind it and there's a long queue back to the market junction. Nobody seems injured. A power cable looks like it's hanging low near the tree and I saw sparks once. People are trying to drag branches away by hand. The school lets out in 40 minutes." },
      { label: 'Collision with injury', text: "Multi-vehicle collision on the ring road, outer lane: a truck, a car and two bikes. A woman in the car is trapped, she's conscious but bleeding from the head. There's a smell of fuel near the truck, which is on its side. Two lanes are blocked and vehicles keep braking suddenly, there was almost another crash. I'm standing about 50 metres away. I don't know the nearest landmark, I think I saw a sign saying 'Exit 7'." }
    ],
    disaster: [
      { label: 'Sudden flooding', text: "Water has been rising in our lane (Lakeview Colony, Block C) for 2 hours after the heavy rain. It's knee-deep and still rising and has entered ground-floor homes. Several elderly residents and two bedridden patients live on ground floors. The electricity is still on and there are wires near the water. The drain by the park is overflowing. Mobile network is patchy. We have one small inflatable boat and a few torches." },
      { label: 'Smoke / possible fire', text: "I can see thick black smoke from the third floor of a commercial building across from my apartment, around 7:40 pm. There's a coaching centre on that floor with many students until 8. I don't hear a fire alarm. A shopkeeper said he thinks it's an AC short-circuit. I can see a few people at the windows. I'm on the 5th floor of the opposite building and the smell of burning is starting to come into my flat." },
      { label: 'Vague storm warning', text: "I received a forwarded message: 'Severe cyclonic storm expected, landfall in 24-36 hrs, coastal districts to remain alert, fishermen advised not to venture, avoid low-lying areas.' There is no date, no named source and no clear place. I live in a tin-roofed house about 2 km from the coast with my mother and two children. We only have a motorbike. I don't know if we should leave or when." }
    ],
    civic: [
      { label: 'Overflowing garbage', text: "The garbage collection point at the corner of 4th Cross and Temple Road has been overflowing for 9 days. Rotting waste is spilling onto the road, stray dogs and cattle scatter it, there's a bad smell, flies, and mosquito breeding, and there are already dengue cases in our lane. The garbage truck hasn't come since last Tuesday. I messaged the ward office once and got no response. Many children walk this way to school." },
      { label: 'Dangerous pothole', text: "There is a very deep pothole (roughly 1.5 ft wide and 8 inches deep) in the middle of Gandhi Nagar Main Road, right before the bus stop opposite City Hospital. Two bike riders fell there yesterday evening and an auto almost overturned. It fills with water when it rains so it becomes invisible. It has been there for about a month. I want to file a complaint and need help writing it. (Attach a photo below if you have one.)" },
      { label: 'Broken streetlight', text: "The streetlight outside St. Mary's Primary School on Lake Road has been off for 3 weeks and two other lights on the same stretch flicker. It's pitch dark by 6 pm in winter and children from evening tuition walk home this way. A woman's phone was snatched near the same spot last week. The pole has a number plate that I think says '47-B'. I want to report this to the right department." }
    ],
    news: [
      { label: 'Viral forward', text: "FORWARDED MANY TIMES: 'BREAKING!! Government will shut down ATMs for 7 days from Monday and all notes above 500 will be invalid, as per RBI circular dated 12th. Withdraw all your cash TODAY. Share with everyone!!! Source: confirmed by my cousin who works in a bank.'" },
      { label: 'Article excerpt', text: "Local daily excerpt: 'A fire at the Riverside chemical warehouse on Tuesday night injured at least 12 workers, according to witnesses. The company's spokesperson said the blaze was minor and fully contained, while a fire department official, speaking anonymously, said the building lacked a valid safety certificate. The mayor demanded an inquiry. Residents reported a strong chemical smell in nearby areas, though authorities have not confirmed any health risk.'" },
      { label: 'Miracle-cure post', text: "Social media post: 'New study PROVES that drinking hot lemon water cures 90% of viral infections, doctors don't want you to know! A university in Germany tested 10,000 patients. Read the full report at the link in bio. Share before it's deleted!'" }
    ]
  };

  // ---------------------------------------------------------------------
  // DOM refs and state
  // ---------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const textInput = $('textInput');
  const charCount = $('charCount');
  const domainSelect = $('domainSelect');
  const sampleButtons = $('sampleButtons');
  const sampleBanner = $('sampleBanner');
  const dropzone = $('dropzone');
  const fileInput = $('fileInput');
  const preview = $('preview');
  const previewImg = $('previewImg');
  const previewName = $('previewName');
  const micBtn = $('micBtn');
  const micLabel = $('micLabel');
  const voiceStatus = $('voiceStatus');
  const analyzeBtn = $('analyzeBtn');
  const analyzeLabel = $('analyzeLabel');
  const formError = $('formError');
  const loading = $('loading');
  const loadingText = $('loadingText');
  const errorCard = $('errorCard');
  const errorText = $('errorText');
  const results = $('results');
  const resultsBody = $('resultsBody');
  const resultsMeta = $('resultsMeta');

  let imageFile = null;
  let previewUrl = null;
  let busy = false;
  let lastData = null; // { result, meta }
  let loadingTimer = null;

  // ---------------------------------------------------------------------
  // Small DOM helper (all dynamic content is inserted as text, never as HTML)
  // ---------------------------------------------------------------------
  function el(tag, opts, children) {
    const node = document.createElement(tag);
    if (opts) {
      if (opts.cls) node.className = opts.cls;
      if (opts.text != null) node.textContent = opts.text;
      if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, v);
    }
    (children || []).forEach((c) => c && node.appendChild(c));
    return node;
  }
  const badge = (text, cls, extra) => el('span', { cls: `badge ${cls || ''} ${extra || ''}`.trim(), text });

  // ---------------------------------------------------------------------
  // Text input, counter, samples
  // ---------------------------------------------------------------------
  function updateCount() {
    charCount.textContent = `${textInput.value.length} / ${MAX_TEXT}`;
  }
  textInput.addEventListener('input', () => {
    updateCount();
    sampleBanner.hidden = true;
    formError.hidden = true;
  });

  function renderSamples() {
    sampleButtons.replaceChildren();
    (SAMPLES[domainSelect.value] || []).forEach((s) => {
      const b = el('button', { cls: 'chip', text: s.label, attrs: { type: 'button' } });
      b.addEventListener('click', () => {
        stopListening();
        textInput.value = s.text;
        updateCount();
        sampleBanner.hidden = false;
        formError.hidden = true;
        textInput.focus();
      });
      sampleButtons.appendChild(b);
    });
  }
  domainSelect.addEventListener('change', renderSamples);

  $('clearBtn').addEventListener('click', () => {
    stopListening();
    textInput.value = '';
    updateCount();
    removeImage();
    sampleBanner.hidden = true;
    formError.hidden = true;
    voiceStatus.textContent = '';
  });

  // ---------------------------------------------------------------------
  // Image upload
  // ---------------------------------------------------------------------
  function showFormError(msg) {
    formError.textContent = msg;
    formError.hidden = false;
  }

  function setImage(file) {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      showFormError('Unsupported file type. Please choose a JPG, PNG or WEBP image.');
      return;
    }
    if (file.size === 0) {
      showFormError('That image file is empty.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showFormError(`That image is too large (${(file.size / 1048576).toFixed(1)} MB). The maximum is 8 MB.`);
      return;
    }
    formError.hidden = true;
    removeImage();
    imageFile = file;
    previewUrl = URL.createObjectURL(file);
    previewImg.src = previewUrl;
    previewName.textContent = `${file.name} · ${(file.size / 1024).toFixed(0)} KB`;
    preview.hidden = false;
  }

  function removeImage() {
    imageFile = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    previewImg.removeAttribute('src');
    preview.hidden = true;
    fileInput.value = '';
  }

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', () => setImage(fileInput.files && fileInput.files[0]));
  ['dragenter', 'dragover'].forEach((ev) =>
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropzone.classList.add('is-over');
    })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-over');
    })
  );
  dropzone.addEventListener('drop', (e) => {
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    setImage(f);
  });
  $('removeImgBtn').addEventListener('click', removeImage);

  // ---------------------------------------------------------------------
  // Voice input (Web Speech API, only if the browser really supports it)
  // ---------------------------------------------------------------------
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;
  let voiceBase = '';
  let voiceFinal = '';

  function setListeningUI(on) {
    listening = on;
    micBtn.classList.toggle('is-listening', on);
    micBtn.setAttribute('aria-pressed', String(on));
    micLabel.textContent = on ? 'Stop listening' : 'Start voice input';
  }

  function stopListening() {
    if (recognition && listening) {
      try { recognition.stop(); } catch (_) { /* ignore */ }
    }
  }

  function startListening() {
    voiceBase = textInput.value;
    if (voiceBase && !/\s$/.test(voiceBase)) voiceBase += ' ';
    voiceFinal = '';
    recognition = new SpeechRec();
    recognition.lang = navigator.language || 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setListeningUI(true);
      voiceStatus.textContent = 'Listening… speak now. Press the button again to stop.';
    };
    recognition.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) voiceFinal += t;
        else interim += t;
      }
      textInput.value = (voiceBase + voiceFinal + interim).slice(0, MAX_TEXT);
      updateCount();
      sampleBanner.hidden = true;
    };
    recognition.onerror = (e) => {
      const messages = {
        'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser settings and try again.',
        'service-not-allowed': 'Speech recognition is blocked in this browser or context.',
        'no-speech': 'No speech was detected. Please try again.',
        'audio-capture': 'No microphone was found.',
        network: 'Speech recognition needs a network connection in this browser.',
        aborted: ''
      };
      const m = messages[e.error];
      voiceStatus.textContent = m !== undefined ? m : `Voice input error: ${e.error}`;
    };
    recognition.onend = () => {
      setListeningUI(false);
      if (!voiceStatus.textContent.startsWith('Microphone') && !voiceStatus.textContent.startsWith('No ') && !voiceStatus.textContent.startsWith('Speech') && !voiceStatus.textContent.startsWith('Voice')) {
        voiceStatus.textContent = voiceFinal ? 'Voice input added to the text box. You can edit it.' : '';
      }
    };
    try {
      voiceStatus.textContent = 'Requesting microphone…';
      recognition.start();
    } catch (err) {
      setListeningUI(false);
      voiceStatus.textContent = 'Could not start voice input. Please try again.';
    }
  }

  if (!SpeechRec) {
    micBtn.disabled = true;
    micLabel.textContent = 'Voice input unavailable';
    voiceStatus.textContent = 'This browser does not support speech recognition. Try Chrome or Edge, or type instead.';
  } else {
    micBtn.addEventListener('click', () => (listening ? stopListening() : startListening()));
  }

  // ---------------------------------------------------------------------
  // Analyze
  // ---------------------------------------------------------------------
  function setBusy(on) {
    busy = on;
    analyzeBtn.disabled = on;
    analyzeBtn.setAttribute('aria-busy', String(on));
    analyzeLabel.textContent = on ? 'Analyzing…' : 'Analyze with Gemini';
    loading.hidden = !on;
    if (on) {
      const started = Date.now();
      loadingText.textContent = 'Sending your input to the server…';
      loadingTimer = setInterval(() => {
        const s = (Date.now() - started) / 1000;
        loadingText.textContent =
          s < 2 ? 'Sending your input to the server…' : s < 10 ? 'Waiting for Gemini to analyse your input…' : 'Still working — thorough analysis can take up to a minute…';
      }, 1000);
    } else if (loadingTimer) {
      clearInterval(loadingTimer);
      loadingTimer = null;
    }
  }

  async function analyze() {
    if (busy) return;
    formError.hidden = true;
    errorCard.hidden = true;

    const text = textInput.value.trim();
    if (!text && !imageFile) {
      showFormError('Please describe the situation, add an image, or use the microphone first.');
      textInput.focus();
      return;
    }
    if (text && text.length < 5 && !imageFile) {
      showFormError('Please add a little more detail so there is something meaningful to analyse.');
      textInput.focus();
      return;
    }
    if (text.length > MAX_TEXT) {
      showFormError(`Text is too long. The limit is ${MAX_TEXT} characters.`);
      return;
    }

    stopListening();
    results.hidden = true;
    setBusy(true);

    const fd = new FormData();
    fd.append('domain', domainSelect.value);
    fd.append('text', text);
    if (imageFile) fd.append('image', imageFile, imageFile.name);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch('/api/analyze', { method: 'POST', body: fd, signal: ctrl.signal });
      let data = null;
      try { data = await res.json(); } catch (_) { /* non-JSON response */ }
      if (!res.ok || !data || !data.ok || !data.result) {
        throw new Error((data && data.error) || `The server returned an unexpected response (HTTP ${res.status}).`);
      }
      lastData = { result: data.result, meta: data.meta || {} };
      renderResults(lastData.result, lastData.meta);
      results.hidden = false;
      results.classList.add('fade-in');
      results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      let msg = err && err.message ? err.message : 'Unknown error.';
      if (err && err.name === 'AbortError') msg = 'The request took too long and was cancelled. Please try again.';
      else if (err instanceof TypeError) msg = 'Could not reach the StructAI server. Make sure it is running (npm start) and you are online, then try again.';
      errorText.textContent = msg;
      errorCard.hidden = false;
      errorCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  analyzeBtn.addEventListener('click', analyze);
  $('retryBtn').addEventListener('click', analyze);

  // ---------------------------------------------------------------------
  // Rendering (schema must match server.js RESPONSE_SCHEMA)
  // ---------------------------------------------------------------------
  const SEV_ICON = { LOW: '●', MEDIUM: '▲', HIGH: '⚠', CRITICAL: '⛔', UNDETERMINED: '?' };
  const SEV_LABEL = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', CRITICAL: 'Critical', UNDETERMINED: 'Undetermined' };

  function section(title, note, bodyNode) {
    return el('section', { cls: 'card' }, [
      el('h3', { cls: 'section-title' }, [document.createTextNode(title), note ? el('small', { text: note }) : null]),
      bodyNode
    ]);
  }
  const empty = (t) => el('p', { cls: 'empty', text: t });
  const bullets = (arr) => el('ul', { cls: 'bullets' }, arr.map((t) => el('li', { text: t })));

  function renderResults(r, meta) {
    resultsBody.replaceChildren();
    results.classList.remove('fade-in');

    const when = meta.generatedAt ? new Date(meta.generatedAt).toLocaleString() : '';
    resultsMeta.textContent = `Generated live by ${meta.model || 'Gemini'}${meta.domainLabel ? ' · Domain: ' + meta.domainLabel : ''}${when ? ' · ' + when : ''}. AI-generated and preliminary — verify important details.`;

    // 1-4 Summary, severity, confidence, category
    const sev = r.severity || 'UNDETERMINED';
    resultsBody.appendChild(
      el('section', { cls: `card summary sev-${sev}` }, [
        el('div', {}, [
          el('p', { cls: 'summary__cat', text: r.detectedCategory }),
          el('p', { cls: 'summary__text', text: r.inputSummary }),
          el('p', { cls: 'summary__reason', text: r.urgencyReason ? `Why this severity: ${r.urgencyReason}` : '' })
        ]),
        el('div', { cls: 'summary__side' }, [
          badge(`${SEV_ICON[sev] || ''} ${SEV_LABEL[sev] || sev} severity`, sev, 'badge--lg'),
          el('div', { cls: 'confidence' }, [
            el('strong', { text: `${r.confidence}%` }),
            document.createTextNode('model’s self-reported confidence (not a verification)')
          ])
        ])
      ])
    );

    // Immediate actions (numbered, checkable)
    const actions = el('div', { cls: 'list' });
    if (r.immediateActions.length) {
      r.immediateActions.forEach((a) => {
        const box = el('input', { attrs: { type: 'checkbox', 'aria-label': `Mark step ${a.step} done` } });
        const card = el('div', { cls: 'action' }, [
          el('div', { cls: 'action__num', text: String(a.step), attrs: { 'aria-hidden': 'true' } }),
          el('label', { cls: 'action__check' }, [
            box,
            el('div', {}, [el('div', { cls: 'action__text', text: a.action }), a.reason ? el('div', { cls: 'action__reason', text: `Why: ${a.reason}` }) : null])
          ]),
          badge(`${a.priority} priority`, a.priority)
        ]);
        box.addEventListener('change', () => card.classList.toggle('is-done', box.checked));
        actions.appendChild(card);
      });
    } else {
      actions.appendChild(empty('No immediate actions were suggested.'));
    }
    resultsBody.appendChild(section('Immediate action checklist', 'in suggested order', actions));

    // Recommended next step
    if (r.recommendedNextStep) {
      resultsBody.appendChild(el('section', { cls: 'callout callout--next' }, [el('h3', { text: 'Recommended next step' }), el('p', { text: r.recommendedNextStep })]));
    }

    // Warnings + missing info side by side
    resultsBody.appendChild(
      el('div', { cls: 'grid-2' }, [
        el('section', { cls: 'callout callout--warn' }, [el('h3', { text: 'Warnings' }), r.warnings.length ? bullets(r.warnings) : empty('No specific warnings.')]),
        el('section', { cls: 'callout callout--missing' }, [el('h3', { text: 'Missing information' }), r.missingInformation.length ? bullets(r.missingInformation) : empty('Nothing important flagged as missing.')])
      ])
    );

    // Extracted facts
    const facts = el('ul', { cls: 'list' });
    if (r.extractedFacts.length) {
      r.extractedFacts.forEach((f) => {
        facts.appendChild(
          el('li', { cls: `item ${f.certainty === 'UNCERTAIN' ? 'item--uncertain' : ''}` }, [
            el('div', { cls: 'item__main' }, [el('div', { cls: 'item__title', text: f.fact })]),
            el('div', { cls: 'item__badges' }, [badge(f.certainty, f.certainty), badge(`from ${f.source.toLowerCase()}`, '', 'src')])
          ])
        );
      });
    } else {
      facts.appendChild(empty('No facts were extracted.'));
    }
    resultsBody.appendChild(section('Extracted facts', 'CONFIRMED = stated in your input · INFERRED = AI reasoning', facts));

    // Domain details
    if (r.domainDetails.length) {
      const grid = el('div', { cls: 'detail-grid' });
      r.domainDetails.forEach((d) => {
        grid.appendChild(el('div', { cls: 'detail' }, [el('div', { cls: 'detail__label', text: d.label }), el('div', { cls: 'detail__value', text: d.value }), badge(d.certainty, d.certainty)]));
      });
      resultsBody.appendChild(section('Domain details', meta.domainLabel || '', grid));
    }

    // Key findings
    const findings = el('ul', { cls: 'list' });
    if (r.keyFindings.length) {
      r.keyFindings.forEach((k) => {
        findings.appendChild(
          el('li', { cls: 'item' }, [
            el('div', { cls: 'item__main' }, [el('div', { cls: 'item__title', text: k.title }), el('div', { cls: 'item__desc', text: k.description })]),
            el('div', { cls: 'item__badges' }, [badge(`${k.priority} priority`, k.priority)])
          ])
        );
      });
    } else {
      findings.appendChild(empty('No key findings.'));
    }
    resultsBody.appendChild(section('Key findings', '', findings));

    // Additional recommendations
    if (r.additionalActions.length) {
      resultsBody.appendChild(section('Additional recommendations', '', bullets(r.additionalActions)));
    }

    // Draft message (user must review and send it themselves)
    if (r.draftMessage) {
      const copyDraft = el('button', { cls: 'btn btn--ghost btn--sm', text: 'Copy draft', attrs: { type: 'button' } });
      copyDraft.addEventListener('click', () => copyText(r.draftMessage, copyDraft, 'Copy draft'));
      resultsBody.appendChild(
        section('Draft you can review and send yourself', 'StructAI does not send anything', el('div', {}, [el('div', { cls: 'draft', text: r.draftMessage }), el('div', { cls: 'draft-actions' }, [copyDraft])]))
      );
    }

    resultsBody.appendChild(el('p', { cls: 'disclaimer', text: r.disclaimer }));
  }

  // ---------------------------------------------------------------------
  // Copy / download / print / reset
  // ---------------------------------------------------------------------
  function buildReportText(r, meta) {
    const L = [];
    const hr = '-'.repeat(60);
    L.push('StructAI – Analysis Report', `Model: ${meta.model || 'Gemini'}   Domain: ${meta.domainLabel || ''}`, `Generated: ${meta.generatedAt || ''}`, hr);
    L.push(`CATEGORY: ${r.detectedCategory}`, `SEVERITY: ${r.severity} (preliminary, AI-generated)`, `MODEL SELF-REPORTED CONFIDENCE: ${r.confidence}% (not a verification)`, '', 'SUMMARY', r.inputSummary, '', `WHY THIS SEVERITY: ${r.urgencyReason}`, '');
    if (r.immediateActions.length) {
      L.push('IMMEDIATE ACTIONS');
      r.immediateActions.forEach((a) => L.push(`${a.step}. [${a.priority}] ${a.action}${a.reason ? `\n   Why: ${a.reason}` : ''}`));
      L.push('');
    }
    if (r.recommendedNextStep) L.push('RECOMMENDED NEXT STEP', r.recommendedNextStep, '');
    if (r.warnings.length) L.push('WARNINGS', ...r.warnings.map((w) => `- ${w}`), '');
    if (r.missingInformation.length) L.push('MISSING INFORMATION', ...r.missingInformation.map((w) => `- ${w}`), '');
    if (r.extractedFacts.length) L.push('EXTRACTED FACTS', ...r.extractedFacts.map((f) => `- ${f.fact} [${f.certainty}, from ${f.source.toLowerCase()}]`), '');
    if (r.domainDetails.length) L.push('DOMAIN DETAILS', ...r.domainDetails.map((d) => `- ${d.label}: ${d.value} [${d.certainty}]`), '');
    if (r.keyFindings.length) L.push('KEY FINDINGS', ...r.keyFindings.map((k) => `- [${k.priority}] ${k.title}: ${k.description}`), '');
    if (r.additionalActions.length) L.push('ADDITIONAL RECOMMENDATIONS', ...r.additionalActions.map((a) => `- ${a}`), '');
    if (r.draftMessage) L.push('DRAFT MESSAGE (review before sending)', r.draftMessage, '');
    L.push(hr, `DISCLAIMER: ${r.disclaimer}`);
    return L.join('\n');
  }

  async function copyText(text, btn, resetLabel) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
    }
    btn.textContent = ok ? 'Copied ✓' : 'Copy failed';
    setTimeout(() => (btn.textContent = resetLabel), 1800);
  }

  function download(filename, mime, content) {
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const stamp = () => new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);

  $('copyBtn').addEventListener('click', (e) => lastData && copyText(buildReportText(lastData.result, lastData.meta), e.currentTarget, 'Copy report'));
  $('downloadTxtBtn').addEventListener('click', () => lastData && download(`structai-report-${stamp()}.txt`, 'text/plain;charset=utf-8', buildReportText(lastData.result, lastData.meta)));
  $('downloadJsonBtn').addEventListener('click', () => lastData && download(`structai-report-${stamp()}.json`, 'application/json', JSON.stringify(lastData, null, 2)));
  $('printBtn').addEventListener('click', () => window.print());
  $('againBtn').addEventListener('click', () => {
    results.hidden = true;
    errorCard.hidden = true;
    lastData = null;
    textInput.value = '';
    updateCount();
    removeImage();
    sampleBanner.hidden = true;
    voiceStatus.textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    textInput.focus({ preventScroll: true });
  });

  // About dialog
  const aboutDialog = $('aboutDialog');
  $('aboutBtn').addEventListener('click', () => {
    if (typeof aboutDialog.showModal === 'function') aboutDialog.showModal();
    else aboutDialog.setAttribute('open', '');
  });

  // Init
  renderSamples();
  updateCount();
})();
