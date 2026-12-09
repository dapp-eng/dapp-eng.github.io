export const PROJECT_DETAILS = {
  proj_muara: {
    overview:
      "Multi stage logistics forecasting and emergency dispatch engine linking seven East Java Pertamina fuel terminals to 920 retail stations. Anticipates depletion spikes ahead of delivery cycles and dynamically reroutes standby tanker fleets to minimize costly dry stockouts.",
    workflow: [
      { title: "Telemetry Ingest", desc: "Consolidate daily terminal dispatches and station sales logs" },
      { title: "Depletion Model", desc: "Forecast hourly tank drawdowns across 920 service nodes" },
      { title: "Risk Scoring", desc: "Detect stations entering stockout windows before cutoff" },
      { title: "Route Graph", desc: "Map travel distances across East Java road corridors" },
      { title: "Fleet Solver", desc: "Optimize emergency tanker allocation within shift limits" },
      { title: "Dispatch Audit", desc: "Track 88.6% stockout reduction and 782,500 km saved" }
    ],
    skills: ["Operations Research", "Demand Forecasting", "Network Routing", "Discrete Simulation", "Energy Logistics"],
    techCategories: {
      languages: ["Python", "SQL"],
      libraries: ["Pandas", "SciPy", "NetworkX", "LightGBM"],
      methods: ["Time Series Forecasting", "Vehicle Routing Problem", "Monte Carlo Audit"]
    }
  },
  proj_geostunting: {
    overview:
      "National spatial intelligence pipeline evaluating child stunting risk across 514 Indonesian regencies and cities. Accounts for local geographic heterogeneity rather than one size fits all national averages, surfacing actionable district nutrition clusters.",
    workflow: [
      { title: "Spatial Join", desc: "Align health surveys across 514 district polygon shapefiles" },
      { title: "Feature Matrix", desc: "Encode sanitation, nutrition access, and socioeconomic drivers" },
      { title: "Local Weights", desc: "Compute spatial kernels and Moran autocorrelation scores" },
      { title: "Geo Regression", desc: "Train geographically weighted model lifting R2 to 0.62" },
      { title: "Priority Map", desc: "Deliver interactive zoning dashboard for targeted intervention" }
    ],
    skills: ["Geospatial ML", "Spatial Econometrics", "Public Health Analytics", "Policy Targeting"],
    techCategories: {
      languages: ["Python", "R", "JavaScript"],
      libraries: ["GeoPandas", "PySAL", "Scikit Learn", "Leaflet"],
      methods: ["Geographically Weighted Regression", "Spatial Autocorrelation", "Cluster Zoning"]
    }
  },
  proj_radensa: {
    overview:
      "Early warning epidemiological system predicting weekly dengue incidence across 44 Jakarta subdistricts using 20,592 historical health, rainfall, temperature, and humidity records paired with a live district risk dashboard.",
    workflow: [
      { title: "Climate Sync", desc: "Merge 20,592 weekly BMKG weather and health surveillance rows" },
      { title: "Lag Engineering", desc: "Extract rolling rainfall lags and mosquito incubation windows" },
      { title: "LightGBM Fit", desc: "Train gradient boosted model achieving 0.77 R2 and 2.95 MAE" },
      { title: "Error Calibration", desc: "Validate district level variance across monsoon peaks" },
      { title: "Risk Web App", desc: "Publish interactive 44 district alert forecasts on Netlify" }
    ],
    skills: ["Epidemiological Forecasting", "Feature Engineering", "Gradient Boosting", "Public Health UI"],
    techCategories: {
      languages: ["Python", "HTML", "CSS"],
      libraries: ["LightGBM", "Pandas", "NumPy", "Chart.js"],
      methods: ["Spatiotemporal Lags", "Cross Validation", "MAE Optimization"]
    }
  },
  proj_bluradar: {
    overview:
      "Customer acquisition and activation intelligence blueprint built for blu by BCA Digital. Synthesizes 8,726 real app store reviews to isolate onboarding friction before first transaction, then guides offline campus outreach with 10,000 Monte Carlo runs.",
    workflow: [
      { title: "Review Mining", desc: "Scrape and categorize 8,726 digital banking user reviews" },
      { title: "Friction Audit", desc: "Isolate KYC dropoff points before first completed transaction" },
      { title: "Stochastic Sim", desc: "Stress test outreach conversion across 10,000 Monte Carlo trials" },
      { title: "Outreach UI", desc: "Deploy geo activation planner trimming projected CAC by 53%" }
    ],
    skills: ["Growth Analytics", "NLP Topic Extraction", "Monte Carlo Modeling", "Fintech Strategy"],
    techCategories: {
      languages: ["Python", "JavaScript"],
      libraries: ["Scikit Learn", "NLTK", "NumPy", "Vercel"],
      methods: ["Funnel Friction Audit", "Stochastic Simulation", "CAC Optimization"]
    }
  },
  proj_trace: {
    overview:
      "Privacy preserving biometric architecture protecting facial identity vectors against database leaks. Transforms raw face embeddings into revocable mathematical keys that can be instantly reissued if compromised.",
    workflow: [
      { title: "Face Embedding", desc: "Extract compact facial identity features across 1,057 test samples" },
      { title: "Random Token", desc: "Bind biometric geometry with replaceable user secret transforms" },
      { title: "Template Lock", desc: "Enforce non invertibility so leaked hashes cannot rebuild faces" },
      { title: "Attack Benchmark", desc: "Cut reidentification exposure from 20.62% down to 0.095%" },
      { title: "Instant Reissue", desc: "Verify zero cross matching between revoked and fresh tokens" }
    ],
    skills: ["Biometric Privacy", "Deep Representation", "Adversarial Testing", "Scientific Writing"],
    techCategories: {
      languages: ["Python"],
      libraries: ["PyTorch", "FaceNet", "NumPy", "SciPy"],
      methods: ["Cancelable Biometrics", "BioHashing Benchmark", "Revocability Audit"]
    }
  },
  proj_tweettrade: {
    overview:
      "Quantitative equity forecasting study uniting 18,217 Indonesian X financial discussions with IHSG macroeconomic telemetry across 22 ablation setups to improve BBCA daily price prediction accuracy.",
    workflow: [
      { title: "Market & Tweets", desc: "Align 18,217 filtered BBCA tweets with IHSG market series" },
      { title: "Lexicon & NLP", desc: "Score daily bullish and bearish crowd sentiment pressure" },
      { title: "Feature Search", desc: "Evaluate 22 multivariate lag and macro indicator sets" },
      { title: "LSTM Training", desc: "Fit deep sequence regressor reaching 0.9189 test R2" },
      { title: "Backtest Engine", desc: "Validate strategy signals yielding +2.19% alpha return" }
    ],
    skills: ["Sequence Deep Learning", "Sentiment Extraction", "Backtesting", "Quant Research"],
    techCategories: {
      languages: ["Python", "JavaScript"],
      libraries: ["PyTorch", "Scikit Learn", "Pandas", "Netlify"],
      methods: ["LSTM Sequence Modeling", "Significance Testing", "Trading Simulation"]
    }
  },
  proj_poseidon: {
    overview:
      "Maritime surveillance pipeline fusing Sentinel 1 SAR satellite radar passes with Global Fishing Watch AIS signals across Indonesian waters WPPNRI 711 to surface dark vessels missing transponders.",
    workflow: [
      { title: "SAR & AIS Fusion", desc: "Match 184,000+ satellite radar blips against AIS broadcasts" },
      { title: "Dark Vessel Filter", desc: "Isolate detections lacking valid vessel identity signals" },
      { title: "Hotspot Kernel", desc: "Aggregate illegal zone persistence across fishing corridors" },
      { title: "Patrol Ranking", desc: "Score top 10 patrol zones validated against 44 real cases" }
    ],
    skills: ["Remote Sensing", "Maritime Analytics", "Spatial Indexing", "Anomaly Triage"],
    techCategories: {
      languages: ["Python"],
      libraries: ["GeoPandas", "Rasterio", "Shapely", "Scikit Learn"],
      methods: ["SAR AIS Matching", "Hotspot Prioritization", "Recall Evaluation"]
    }
  },
  proj_unair: {
    overview:
      "Dual track Kaggle solution taking 1st place in both seismic magnitude forecasting and software binary compiler family identification through disciplined fold validation and heterogeneous ensembling.",
    workflow: [
      { title: "Event Grouping", desc: "Prevent temporal leakage via earthquake grouped folds" },
      { title: "Seismic Stacking", desc: "Blend four regression learners reaching 0.1837 TWMAE" },
      { title: "Binary Parsing", desc: "Extract opcodes, n grams, and control structural tokens" },
      { title: "Multi View Voting", desc: "Fuse five classifiers across three code views to 0.613 F1" }
    ],
    skills: ["Competitive ML", "Model Stacking", "Leakage Prevention", "Disassembly NLP"],
    techCategories: {
      languages: ["Python"],
      libraries: ["LightGBM", "XGBoost", "CatBoost", "Scikit Learn"],
      methods: ["GroupKFold CV", "Out of Fold Blending", "Multi View Classification"]
    }
  },
  proj_talenttrack: {
    overview:
      "Production style automated ETL orchestrator continuously harvesting daily Indonesian tech vacancies into a normalized PostgreSQL star schema backed by containerized Apache Airflow DAGs.",
    workflow: [
      { title: "Daily Scrape", desc: "Collect fresh job listings cleanly via scheduled collectors" },
      { title: "Text Parsing", desc: "Normalize titles, seniority tiers, and 9,267 skill links" },
      { title: "Airflow DAG", desc: "Orchestrate idempotent retries and validation tasks" },
      { title: "Warehouse Sync", desc: "Persist 124,000+ structured records inside PostgreSQL" }
    ],
    skills: ["Data Pipelines", "Workflow Orchestration", "Relational Schema Design", "Containerization"],
    techCategories: {
      languages: ["Python", "SQL"],
      libraries: ["Apache Airflow", "PostgreSQL", "Docker", "SQLAlchemy"],
      methods: ["Daily Batch ETL", "Schema Normalization", "Idempotent Backfills"]
    }
  },
  proj_jobml: {
    overview:
      "Semantic career intelligence application transforming unstructured job descriptions into 37 cohesive occupation clusters using sentence transformers, HDBSCAN density clustering, and interactive salary regression.",
    workflow: [
      { title: "Skill NER", desc: "Extract named tools, degrees, and certificates from listings" },
      { title: "Dense Vectors", desc: "Encode descriptions with pretrained transformer embeddings" },
      { title: "HDBSCAN Map", desc: "Discover 37 job families at 0.4419 silhouette score" },
      { title: "Salary Predictor", desc: "Serve 0.6603 R2 compensation calculator on Streamlit" }
    ],
    skills: ["Named Entity Recognition", "Unsupervised Clustering", "Compensation Modeling", "App Deployment"],
    techCategories: {
      languages: ["Python"],
      libraries: ["Sentence Transformers", "HDBSCAN", "Streamlit", "Scikit Learn"],
      methods: ["Density Clustering", "NER Extraction", "Regression Explainability"]
    }
  },
  proj_casting: {
    overview:
      "Industrial quality inspection system benchmarked across five severe imaging corruptions, combining denoising restoration with unsupervised autoencoder reconstruction heatmaps for zero label defect localization.",
    workflow: [
      { title: "Stress Testing", desc: "Evaluate accuracy drop across five optical noise corruptions" },
      { title: "Denoise Filter", desc: "Restore surface texture lifting noisy accuracy to 98.60%" },
      { title: "Autoencoder", desc: "Learn normal metal surface manifold without defect labels" },
      { title: "Defect Boxes", desc: "Threshold residual errors achieving 100% defect recall" },
      { title: "Vision App", desc: "Interactive Streamlit inspection console for QA engineers" }
    ],
    skills: ["Computer Vision", "Anomaly Localization", "Image Denoising", "Industrial QA"],
    techCategories: {
      languages: ["Python"],
      libraries: ["PyTorch", "OpenCV", "Streamlit", "NumPy"],
      methods: ["Convolutional Autoencoder", "Reconstruction Error Maps", "Robustness Auditing"]
    }
  },
  proj_sipangan: {
    overview:
      "Food inflation early warning tracker projecting national Indonesian rice prices across 1 to 3 month horizons from 196 monthly records covering 37 macroeconomic, fertilizer, and El Nino climate drivers.",
    workflow: [
      { title: "Macro Assembly", desc: "Unify 196 months across 37 price, stock, and weather series" },
      { title: "Spike Labeling", desc: "Define acute food inflation shock thresholds cleanly" },
      { title: "LSTM & RF", desc: "Forecast price trajectory at 1.21% MAPE and alert spikes" },
      { title: "Policy Brief", desc: "Summarize supply triggers into visual decision infographic" }
    ],
    skills: ["Macro Forecasting", "Anomaly Classification", "Data Storytelling", "Policy Analytics"],
    techCategories: {
      languages: ["Python"],
      libraries: ["TensorFlow", "Scikit Learn", "Pandas", "Matplotlib"],
      methods: ["Multivariate LSTM", "Random Forest Alerts", "Seasonal Decomposition"]
    }
  },
  proj_cbsem: {
    overview:
      "Behavioral technology adoption study evaluating 174 survey responses via Covariance Based Structural Equation Modeling to quantify how emotional enjoyment outweighs utility in e book reader adoption.",
    workflow: [
      { title: "Construct Design", desc: "Define latent attitude, usefulness, and hedonic constructs" },
      { title: "CFA Screening", desc: "Verify factor loadings and reliability across 174 responses" },
      { title: "SEM Path Fit", desc: "Estimate structural paths explaining 58.4% adoption R2" },
      { title: "RPubs Brief", desc: "Publish reproducible coefficient tables and fit diagnostics" }
    ],
    skills: ["Psychometrics", "Hypothesis Testing", "Multivariate Statistics", "Survey Analytics"],
    techCategories: {
      languages: ["R"],
      libraries: ["lavaan", "semPlot", "ggplot2", "RPubs"],
      methods: ["Confirmatory Factor Analysis", "Covariance Based SEM", "Latent Path Testing"]
    }
  },
  proj_disco: {
    overview:
      "Cross sector MSME profitability intelligence framework predicting small enterprise earnings at 0.91 R2 across 13,564 Indonesian businesses and clustering peers into three capital efficiency tiers.",
    workflow: [
      { title: "Data Cleaning", desc: "Standardize 13,564 MSME balance sheet and expense logs" },
      { title: "Efficiency Ratios", desc: "Engineer asset turnover and labor productivity ratios" },
      { title: "XGBoost Fit", desc: "Predict annual business profit reaching 0.91 test R2" },
      { title: "Tier Profiling", desc: "Cluster firms into three actionable performance cohorts" }
    ],
    skills: ["Financial Modeling", "Enterprise Segmentation", "Feature Engineering", "Competition ML"],
    techCategories: {
      languages: ["Python"],
      libraries: ["XGBoost", "Pandas", "Scikit Learn", "Seaborn"],
      methods: ["Gradient Boosted Trees", "Ratio Engineering", "Cohort Benchmarking"]
    }
  },
  proj_diabetes: {
    overview:
      "Clinical screening model fusing ten NHANES medical survey tables to detect early stage prediabetes despite severe class imbalance via probability threshold tuning.",
    workflow: [
      { title: "Table Fusion", desc: "Join ten NHANES lab, body metrics, and nutrition datasets" },
      { title: "Leakage Check", desc: "Remove post diagnosis targets keeping true screening cues" },
      { title: "Model Compare", desc: "Train Random Forest achieving 0.895 ROC AUC benchmark" },
      { title: "Cutoff Tuning", desc: "Optimize F1 decision threshold to maximize prediabetes recall" }
    ],
    skills: ["Clinical Analytics", "Class Imbalance", "Threshold Optimization", "Biostatistics"],
    techCategories: {
      languages: ["Python"],
      libraries: ["Scikit Learn", "Imbalanced Learn", "Pandas", "NumPy"],
      methods: ["Cost Sensitive Tuning", "ROC AUC Benchmarking", "Stratified Validation"]
    }
  },
  proj_mbg_nlp: {
    overview:
      "Cross platform public sentiment observatory comparing 8,386 Indonesian YouTube and X posts regarding the national free meal program through fine tuned IndoBERT classification and LDA topic discovery.",
    workflow: [
      { title: "Social Harvest", desc: "Collect 8,386 citizen comments across YouTube and X" },
      { title: "Text Hygiene", desc: "Normalize Indonesian slang, emojis, and spam noise" },
      { title: "IndoBERT Score", desc: "Classify sentiment polarity at 0.89 mean model confidence" },
      { title: "LDA Topics", desc: "Extract contrasting policy themes between platforms" }
    ],
    skills: ["Indonesian NLP", "Transformer Classification", "Topic Modeling", "Social Listening"],
    techCategories: {
      languages: ["Python"],
      libraries: ["HuggingFace Transformers", "IndoBERT", "Gensim", "Pandas"],
      methods: ["Transfer Learning", "Latent Dirichlet Allocation", "Platform Polarization Audit"]
    }
  },
  proj_food_index: {
    overview:
      "Regional purchasing power benchmark measuring minimum wage affordability against offline store and online marketplace prices for 11 staple commodities across nine East Java cities.",
    workflow: [
      { title: "Price Scraping", desc: "Gather market and retail prices across nine East Java hubs" },
      { title: "Wage Normalization", desc: "Ratio basket costs against local statutory minimum wages" },
      { title: "Gap Index", desc: "Construct dual affordability indices exposing a 2x regional gap" },
      { title: "Kaggle Release", desc: "Document and publish reproducible open socioeconomic dataset" }
    ],
    skills: ["Economic Indexing", "Web Scraping", "Open Data Curation", "Socioeconomic Analysis"],
    techCategories: {
      languages: ["Python"],
      libraries: ["BeautifulSoup", "Pandas", "NumPy", "Kaggle"],
      methods: ["Index Construction", "Regional Parity Analysis", "Cross Channel Auditing"]
    }
  },
  proj_benzene: {
    overview:
      "Environmental telemetry estimator diagnosing nine multisensor gas array inputs to quantify ambient benzene concentration while auditing multicollinearity and individual sensor marginal lift.",
    workflow: [
      { title: "Sensor Alignment", desc: "Synchronize hourly readings from nine metal oxide gas sensors" },
      { title: "Collinearity Audit", desc: "Measure variance inflation and sensor cross sensitivity" },
      { title: "Partial Residuals", desc: "Isolate marginal contribution per sensor in Statsmodels" },
      { title: "Live Estimator", desc: "Deploy real time benzene prediction tool on Streamlit" }
    ],
    skills: ["Statistical Inference", "Regression Diagnostics", "Telemetry Modeling", "Interactive UI"],
    techCategories: {
      languages: ["Python"],
      libraries: ["Statsmodels", "Streamlit", "Plotly", "Pandas"],
      methods: ["OLS Inference", "VIF Diagnostics", "Partial Residual Analysis"]
    }
  },
  proj_music: {
    overview:
      "Audio signal classification and similarity recommender indexing 999 music tracks across ten genres from 58 timbral, spectral, and MFCC acoustic descriptors.",
    workflow: [
      { title: "Signal Parsing", desc: "Extract 58 MFCC, chroma, and spectral rolloff descriptors" },
      { title: "Genre Modeling", desc: "Compare four classifiers reaching 76.5% accuracy and 0.767 F1" },
      { title: "Confusion Audit", desc: "Inspect genre overlap between blues, rock, and jazz tracks" },
      { title: "Song Matcher", desc: "Serve nearest neighbor cosine similarity music recommender" }
    ],
    skills: ["Digital Signal Processing", "Acoustic Features", "Similarity Search", "Audio ML"],
    techCategories: {
      languages: ["Python"],
      libraries: ["librosa", "Scikit Learn", "Streamlit", "NumPy"],
      methods: ["MFCC Spectral Analysis", "Multi Class Classification", "Cosine Nearest Neighbors"]
    }
  },
  proj_trashcycle: {
    overview:
      "End to end mobile product blueprint comprising 40+ Figma screens engineered to incentivize household waste sorting through scheduled pickup tracking and circular reward points.",
    workflow: [
      { title: "User Interviews", desc: "Identify friction preventing routine household sorting" },
      { title: "Flow Architecture", desc: "Map sort scan, pickup scheduling, and reward journeys" },
      { title: "40+ UI Screens", desc: "Build cohesive high fidelity mobile design system in Figma" },
      { title: "Usability Test", desc: "Validate prototype achieving 88.3% top usability ratings" }
    ],
    skills: ["Product Thinking", "Information Architecture", "Design Systems", "Usability Validation"],
    techCategories: {
      languages: ["Design Tokens"],
      libraries: ["Figma", "Auto Layout", "Interactive Prototypes"],
      methods: ["Journey Mapping", "Heuristic Evaluation", "Task Completion Testing"]
    }
  },
  proj_superstore: {
    overview:
      "Retail merchandising and inventory control suite analyzing 5,009 order transactions worth $2.39M to isolate discount eroded categories and raise automated reorder flags below 20 stock units.",
    workflow: [
      { title: "Ledger Audit", desc: "Aggregate 5,009 retail transactions totaling $2.39M sales" },
      { title: "Margin Matrix", desc: "Pinpoint loss making discounts across product sublines" },
      { title: "Reorder Alerts", desc: "Trigger automated replenishment warnings below 20 SKU units" },
      { title: "Executive App", desc: "Launch interactive KPI drilldown portal via Streamlit" }
    ],
    skills: ["Business Intelligence", "Inventory Control", "Margin Analysis", "Executive Reporting"],
    techCategories: {
      languages: ["Python"],
      libraries: ["Streamlit", "Pandas", "Plotly"],
      methods: ["SKU Velocity Tracking", "Margin Decomposition", "Threshold Alerting"]
    }
  }
};

export function resolveProjectDetails(proj) {
  if (proj.details) return proj.details;
  if (PROJECT_DETAILS[proj.id]) return PROJECT_DETAILS[proj.id];
  const stackList = Array.isArray(proj.stack) && proj.stack.length ? proj.stack : ['Python'];
  return {
    overview: proj.desc || 'Applied data science solution built with measurable domain impact.',
    workflow: [
      { title: "Data Ingestion", desc: "Structure and validate source operational records" },
      { title: "Feature Design", desc: `Transform key domain signals using ${stackList[0]}` },
      { title: "Model Training", desc: "Optimize cross validated performance on core metrics" },
      { title: "Delivery", desc: "Package insights for direct stakeholder decision making" }
    ],
    skills: stackList,
    techCategories: {
      languages: stackList.slice(0, 2),
      libraries: stackList.slice(1),
      methods: [proj.category ? proj.category.toUpperCase() : 'Applied ML']
    }
  };
}
