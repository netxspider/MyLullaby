const TAVUS_API_KEY = import.meta.env.VITE_TAVUS_API_KEY;
const TAVUS_API_BASE = 'https://tavusapi.com';

export interface TavusConversation {
  conversation_id: string;
  status: 'active' | 'ended';
  created_at: string;
  participant_count: number;
}

export interface TavusMessage {
  id: string;
  conversation_id: string;
  speaker: 'user' | 'ai';
  content: string;
  timestamp: string;
}

export interface CreateConversationRequest {
  replica_id?: string;
  conversation_name?: string;
  callback_url?: string;
  conversational_context?: string;
  custom_greeting?: string;
  properties?: {
    max_call_duration?: number;
    participant_left_timeout?: number;
    participant_absent_timeout?: number;
    enable_recording?: boolean;
    enable_transcription?: boolean;
    language?: string;
    enable_closed_captions?: boolean;
    apply_greenscreen?: boolean;
  };
}

export interface CreateConversationResponse {
  conversation_id: string;
  conversation_url: string;
  status: string;
}

export interface TavusReplica {
  replica_id: string;
  replica_name: string;
  created_at: string;
  status: string;
  video_url?: string;
  thumbnail_video_url?: string;
  visibility: string;
  replica_type: string;
  training_progress?: number;
  callback_url?: string;
}

export interface Therapist {
  replica_id: string;
  name: string;
  description: string;
  avatar_url?: string;
  specialties?: string[];
  experience?: string;
  languages?: string[];
  rating?: number;
  status?: string;
  video_url?: string;
  thumbnail_video_url?: string;
  thumbnail_image_url?: string;
}

// Predefined replica IDs for therapists
const THERAPIST_REPLICA_IDS = [
  'r89d84ea6160',
  'rb503aefbca3',
  'r3e70ae923d7',
  'rbfadb437a1e',
  'ra066ab28864'
];

// Enhanced therapist profiles based on replica IDs - these will be merged with API data
const THERAPIST_PROFILES: Record<string, Omit<Therapist, 'replica_id' | 'status' | 'video_url' | 'thumbnail_video_url'>> = {
  'ra066ab28864': {
    name: 'Dr. Raj Gonzalez',
    description: 'Therapist specializing in cultural therapy, family dynamics, and helping individuals navigate life transitions with cultural sensitivity.',
    avatar_url: 'https://images.pexels.com/photos/5327580/pexels-photo-5327580.jpeg',
    specialties: ['Cultural Therapy', 'Family Dynamics', 'Life Transitions', 'Therapy', 'Identity Issues'],
    experience: '9+ years',
    languages: ['English'],
    rating: 4.8
  },
  'r89d84ea6160': {
    name: 'Dr. Sarah Chen',
    description: 'Licensed clinical psychologist specializing in anxiety, stress, and trauma therapy with over 10 years of experience helping individuals achieve better mental health and sleep quality.',
    avatar_url: 'https://images.pexels.com/photos/5327585/pexels-photo-5327585.jpeg',
    specialties: ['Anxiety Disorders', 'Stress Management', 'Trauma Recovery', 'Sleep Disorders', 'PTSD'],
    experience: '10+ years',
    languages: ['English'],
    rating: 4.9
  },
  'rb503aefbca3': {
    name: 'Dr. Michael Torres',
    description: 'Cognitive behavioral therapist focused on helping individuals overcome depression, build resilience, and develop healthy coping mechanisms for better emotional well-being.',
    avatar_url: 'https://images.pexels.com/photos/5327921/pexels-photo-5327921.jpeg',
    specialties: ['Depression', 'CBT', 'Resilience Building', 'Mindfulness', 'Emotional Regulation'],
    experience: '8+ years',
    languages: ['English'],
    rating: 4.8
  },
  'r3e70ae923d7': {
    name: 'Dr. Emily Watson',
    description: 'Specialized in relationship counseling, emotional wellness, and sleep therapy. Helps individuals and couples build stronger connections and achieve better rest.',
    avatar_url: 'https://images.pexels.com/photos/5327647/pexels-photo-5327647.jpeg',
    specialties: ['Relationship Counseling', 'Emotional Wellness', 'Sleep Therapy', 'Couples Therapy', 'Communication'],
    experience: '12+ years',
    languages: ['English'],
    rating: 4.9
  },
  'rbfadb437a1e': {
    name: 'Dr. James Kim',
    description: 'Addiction counselor and mental health specialist focusing on substance abuse recovery, behavioral addictions, and co-occurring mental health disorders.',
    avatar_url: 'https://images.pexels.com/photos/5327656/pexels-photo-5327656.jpeg',
    specialties: ['Addiction Recovery', 'Substance Abuse', 'Behavioral Therapy', 'Dual Diagnosis', 'Relapse Prevention'],
    experience: '15+ years',
    languages: ['English'],
    rating: 4.7
  }
};

// Generate thumbnail image from video URL
export async function generateThumbnailFromVideo(videoUrl: string): Promise<string | null> {
  try {
    console.log('Generating thumbnail from video:', videoUrl);

    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.playsInline = true;

      video.onloadedmetadata = () => {
        // Seek to 2 seconds into the video for a better thumbnail
        video.currentTime = 2;
      };

      video.onseeked = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            resolve(null);
            return;
          }

          // Set canvas dimensions to match video
          canvas.width = video.videoWidth || 320;
          canvas.height = video.videoHeight || 240;

          // Draw video frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          // Convert to data URL
          const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.8);
          console.log('Successfully generated thumbnail from video');
          resolve(thumbnailUrl);
        } catch (error) {
          console.error('Error generating thumbnail:', error);
          resolve(null);
        }
      };

      video.onerror = () => {
        console.error('Error loading video for thumbnail generation');
        resolve(null);
      };

      // Set video source and load
      video.src = videoUrl;
      video.load();

      // Fallback timeout
      setTimeout(() => {
        console.warn('Thumbnail generation timeout');
        resolve(null);
      }, 10000);
    });
  } catch (error) {
    console.error('Error in generateThumbnailFromVideo:', error);
    return null;
  }
}

// Fetch specific replica data from Tavus API
export async function fetchReplicaData(replicaId: string): Promise<TavusReplica | null> {
  try {
    console.log(`Fetching replica data for: ${replicaId}`);

    const response = await fetch(`${TAVUS_API_BASE}/v2/replicas/${replicaId}`, {
      method: 'GET',
      headers: {
        'x-api-key': TAVUS_API_KEY,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Tavus API error for replica ${replicaId}:`, response.status, errorText);
      return null;
    }

    const data: TavusReplica = await response.json();
    console.log(`Successfully fetched replica data for ${replicaId}:`, data);

    return data;
  } catch (error) {
    console.error(`Error fetching replica ${replicaId}:`, error);
    return null;
  }
}

// Get available therapists using specific replica IDs with enhanced data
export async function getAvailableTherapists(): Promise<{ therapists: Therapist[]; serviceAvailable: boolean }> {
  try {
    console.log('Fetching therapist data for specific replica IDs...');

    const therapists: Therapist[] = [];
    let successfulFetches = 0;

    // Fetch data for each replica ID
    for (const replicaId of THERAPIST_REPLICA_IDS) {
      try {
        const replicaData = await fetchReplicaData(replicaId);
        const profile = THERAPIST_PROFILES[replicaId];

        if (replicaData && profile) {
          // Generate thumbnail from video if available
          let thumbnailImageUrl = profile.avatar_url;

          if (replicaData.thumbnail_video_url) {
            console.log(`Generating thumbnail for ${replicaData.replica_name} from video...`);
            const generatedThumbnail = await generateThumbnailFromVideo(replicaData.thumbnail_video_url);
            if (generatedThumbnail) {
              thumbnailImageUrl = generatedThumbnail;
              console.log(`Successfully generated thumbnail for ${replicaData.replica_name}`);
            }
          }

          // Combine API data with predefined profile, prioritizing API name
          const therapist: Therapist = {
            replica_id: replicaId,
            name: profile.name, // Use static human names instead
            description: profile.description,
            avatar_url: thumbnailImageUrl, // Use generated thumbnail or fallback to profile image
            specialties: profile.specialties,
            experience: profile.experience,
            languages: profile.languages,
            rating: profile.rating,
            status: replicaData.status,
            video_url: replicaData.video_url,
            thumbnail_video_url: replicaData.thumbnail_video_url,
            thumbnail_image_url: thumbnailImageUrl
          };

          therapists.push(therapist);
          successfulFetches++;
          console.log(`Successfully processed therapist: ${therapist.name} (${replicaId})`);
        } else if (profile) {
          // Use profile data even if API fetch failed
          const therapist: Therapist = {
            replica_id: replicaId,
            name: profile.name,
            ...profile,
            status: 'unknown'
          };

          therapists.push(therapist);
          console.log(`Using fallback data for therapist: ${therapist.name} (${replicaId})`);
        }
      } catch (error) {
        console.error(`Error processing replica ${replicaId}:`, error);

        // Add fallback therapist data if profile exists
        const profile = THERAPIST_PROFILES[replicaId];
        if (profile) {
          const therapist: Therapist = {
            replica_id: replicaId,
            name: profile.name,
            ...profile,
            status: 'unavailable'
          };
          therapists.push(therapist);
        }
      }
    }

    // Consider service available if we got at least 50% successful fetches
    const serviceAvailable = successfulFetches >= Math.ceil(THERAPIST_REPLICA_IDS.length * 0.5);

    console.log(`Therapist fetch complete: ${successfulFetches}/${THERAPIST_REPLICA_IDS.length} successful, service available: ${serviceAvailable}`);

    return {
      therapists: therapists.length > 0 ? therapists : getFallbackTherapists(),
      serviceAvailable
    };
  } catch (error) {
    console.error('Error getting available therapists:', error);

    return {
      therapists: getFallbackTherapists(),
      serviceAvailable: false
    };
  }
}

// Fallback therapist data when API is completely unavailable
function getFallbackTherapists(): Therapist[] {
  return THERAPIST_REPLICA_IDS.map((replicaId) => {
    const profile = THERAPIST_PROFILES[replicaId];
    if (!profile) return null;
    return {
      replica_id: replicaId,
      name: profile.name,
      ...profile,
      status: 'unavailable'
    };
  }).filter(Boolean) as Therapist[];
}

// Create a new conversation with the AI therapist with multi-language support
export async function createTherapySession(
  userId: string,
  replicaId: string,
  sessionName?: string,
  options?: {
    language?: string;
    enable_closed_captions?: boolean;
    apply_greenscreen?: boolean;
  }
): Promise<CreateConversationResponse> {
  try {
    // Map UI language codes to Tavus API language values
    const languageMapping: Record<string, string> = {
      'english': 'english',
      'french': 'french',
      'german': 'german',
      'spanish': 'spanish',
      'portuguese': 'portuguese',
      'chinese': 'chinese',
      'japanese': 'japanese',
      'hindi': 'hindi',
      'italian': 'italian',
      'korean': 'korean',
      'dutch': 'dutch',
      'polish': 'polish',
      'russian': 'russian',
      'swedish': 'swedish',
      'turkish': 'turkish',
    };

    const tavusLanguage = languageMapping[options?.language || 'english'] || options?.language || 'english';

    // Native-language system prompt so the AI therapist speaks the right language
    const languageContexts: Record<string, string> = {
      'english':    'You are a professional AI therapist providing psychological and emotional support. The user may be dealing with stress, anxiety, trauma, or other mental health concerns. Provide empathetic, evidence-based guidance while maintaining professional boundaries. Always remind users that you are not a replacement for professional medical care in crisis situations. Be supportive, understanding, and help them develop healthy coping strategies.',
      'spanish':    'Eres un terapeuta profesional de IA que brinda apoyo psicológico y emocional en español. El usuario puede estar lidiando con estrés, ansiedad, trauma u otras preocupaciones de salud mental. Proporciona orientación empática basada en evidencia manteniendo límites profesionales.',
      'french':     'Vous êtes un thérapeute IA professionnel fournissant un soutien psychologique et émotionnel en français. Fournissez des conseils empathiques fondés sur des preuves tout en maintenant des limites professionnelles.',
      'german':     'Sie sind ein professioneller KI-Therapeut, der psychologische und emotionale Unterstützung auf Deutsch bietet. Geben Sie einfühlsame, evidenzbasierte Anleitung unter Beibehaltung professioneller Grenzen.',
      'hindi':      'आप एक पेशेवर AI चिकित्सक हैं जो हिंदी में मनोवैज्ञानिक और भावनात्मक सहायता प्रदान करते हैं। सहानुभूतिपूर्ण, साक्ष्य-आधारित मार्गदर्शन प्रदान करें।',
      'italian':    'Sei un terapista IA professionale che fornisce supporto psicologico ed emotivo in italiano. Fornisci una guida empatica basata sull\'evidenza mantenendo confini professionali.',
      'portuguese': 'Você é um terapeuta de IA profissional que fornece apoio psicológico e emocional em português. Forneça orientação empática baseada em evidências mantendo limites profissionais.',
      'japanese':   'あなたは日本語で心理的・感情的サポートを提供するプロのAIセラピストです。専門的な境界を維持しながら、共感的で証拠に基づいた指導を提供してください。',
      'korean':     '당신은 한국어로 심리적, 정서적 지원을 제공하는 전문 AI 치료사입니다. 전문적인 경계를 유지하면서 공감적이고 증거 기반의 지침을 제공하십시오.',
      'chinese':    '您是一位专业的AI治疗师，用中文提供心理和情感支持。在维持专业界限的同时，提供有同理心的、基于证据的指导。',
      'dutch':      'U bent een professionele AI-therapeut die psychologische en emotionele ondersteuning biedt in het Nederlands. Bied empathische, op bewijs gebaseerde begeleiding terwijl u professionele grenzen handhaaft.',
      'polish':     'Jesteś profesjonalnym terapeutą AI zapewniającym wsparcie psychologiczne i emocjonalne w języku polskim. Zapewnij empatyczne wskazówki oparte na dowodach, zachowując profesjonalne granice.',
      'russian':    'Вы профессиональный ИИ-терапевт, оказывающий психологическую и эмоциональную поддержку на русском языке. Предоставляйте чуткое, основанное на доказательствах руководство, соблюдая профессиональные границы.',
      'swedish':    'Du är en professionell AI-terapeut som ger psykologiskt och emotionellt stöd på svenska. Ge empatisk, evidensbaserad vägledning och bibehåll professionella gränser.',
      'turkish':    'Türkçe psikolojik ve duygusal destek sağlayan profesyonel bir AI terapistsiniz. Profesyonel sınırları korurken empatik, kanıta dayalı rehberlik sağlayın.',
    };

    const conversationalContext = languageContexts[tavusLanguage] ||
      `You are a professional AI therapist providing psychological and emotional support in ${tavusLanguage}. Maintain cultural sensitivity and provide empathetic, evidence-based guidance.`;

    console.log(`Starting therapy session — language: ${tavusLanguage}`);

    const response = await fetch(`${TAVUS_API_BASE}/v2/conversations`, {
      method: 'POST',
      headers: {
        'x-api-key': TAVUS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        replica_id: replicaId,
        conversation_name: sessionName || `Therapy Session - ${new Date().toLocaleDateString()}`,
        conversational_context: conversationalContext,
        properties: {
          max_call_duration: 3600,
          participant_left_timeout: 60,
          participant_absent_timeout: 300,
          enable_recording: false,
          enable_transcription: true,
          language: tavusLanguage,          // ← was hardcoded 'english'
          enable_closed_captions: true,
        },
      } as CreateConversationRequest),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Tavus API error:', response.status, errorText);
      throw new Error(`Failed to create therapy session: ${response.status}`);
    }

    const data: CreateConversationResponse = await response.json();
    console.log('Therapy session created:', data);

    return data;
  } catch (error) {
    console.error('Error creating therapy session:', error);
    throw error;
  }
}


// Create conversation with specific language and cultural context
export async function createMultiLanguageTherapySession(
  userId: string,
  replicaId: string,
  language: string,
  sessionName?: string
): Promise<CreateConversationResponse> {
  const languageContexts: Record<string, string> = {
    'spanish': 'Eres un terapeuta profesional de IA que brinda apoyo psicológico y emocional en español.',
    'french': 'Vous êtes un thérapeute IA professionnel fournissant un soutien psychologique et émotionnel en français.',
    'german': 'Sie sind ein professioneller KI-Therapeut, der psychologische und emotionale Unterstützung auf Deutsch bietet.',
    'italian': 'Sei un terapista IA professionale che fornisce supporto psicologico ed emotivo in italiano.',
    'portuguese': 'Você é um terapeuta de IA profissional que fornece apoio psicológico e emocional em português.',
    'japanese': 'あなたは日本語で心理的・感情的サポートを提供するプロのAIセラピストです。',
    'korean': '당신은 한국어로 심리적, 정서적 지원을 제공하는 전문 AI 치료사입니다.',
    'chinese': '您是一位专业的AI治疗师，用中文提供心理和情感支持。',
    'hindi': 'आप एक पेशेवर AI चिकित्सक हैं जो हिंदी में मनोवैज्ञानिक और भावनात्मक सहायता प्रदान करते हैं।',
    'dutch': 'U bent een professionele AI-therapeut die psychologische en emotionele ondersteuning biedt in het Nederlands.',
    'polish': 'Jesteś profesjonalnym terapeutą AI zapewniającym wsparcie psychologiczne i emocjonalne w języku polskim.',
    'russian': 'Вы профессиональный ИИ-терапевт, оказывающий психологическую и эмоциональную поддержку на русском языке.',
    'swedish': 'Du är en professionell AI-terapeut som ger psykologiskt och emotionellt stöd på svenska.',
    'turkish': 'Türkçe psikolojik ve duygusal destek sağlayan profesyonel bir AI terapistsiniz.',
  };

  const conversationalContext = languageContexts[language] ||
    `You are a professional AI therapist providing psychological and emotional support in ${language}. 
    Maintain cultural sensitivity and provide empathetic, evidence-based guidance.`;

  try {
    console.log("Language used: ", language);
    const response = await fetch(`${TAVUS_API_BASE}/v2/conversations`, {
      method: 'POST',
      headers: {
        'x-api-key': TAVUS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        replica_id: replicaId,
        conversation_name: sessionName || `Therapy Session (${language}) - ${new Date().toLocaleDateString()}`,
        conversational_context: conversationalContext,
        properties: {
          max_call_duration: 3600,
          participant_left_timeout: 60,
          participant_absent_timeout: 300,
          enable_recording: false,
          enable_transcription: true,
          language: language,
          enable_closed_captions: true,
          apply_greenscreen: false,
        },
      } as CreateConversationRequest),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Tavus API error:', response.status, errorText);
      throw new Error(`Failed to create therapy session: ${response.status}`);
    }

    const data: CreateConversationResponse = await response.json();
    console.log('Multi-language therapy session created:', data);

    return data;
  } catch (error) {
    console.error('Error creating multi-language therapy session:', error);
    throw error;
  }
}

// Get conversation details
export async function getConversationDetails(
  conversationId: string
): Promise<TavusConversation> {
  try {
    const response = await fetch(`${TAVUS_API_BASE}/v2/conversations/${conversationId}`, {
      method: 'GET',
      headers: {
        'x-api-key': TAVUS_API_KEY,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Tavus API error:', response.status, errorText);
      throw new Error(`Failed to get conversation details: ${response.status}`);
    }

    const data: TavusConversation = await response.json();
    return data;
  } catch (error) {
    console.error('Error getting conversation details:', error);
    throw error;
  }
}

// End a conversation
export async function endTherapySession(conversationId: string): Promise<void> {
  try {
    const response = await fetch(`${TAVUS_API_BASE}/v2/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: {
        'x-api-key': TAVUS_API_KEY,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Tavus API error:', response.status, errorText);
      throw new Error(`Failed to end therapy session: ${response.status}`);
    }

    console.log('Therapy session ended successfully');
  } catch (error) {
    console.error('Error ending therapy session:', error);
    throw error;
  }
}

// Validate API key and connection
export async function validateTavusConnection(): Promise<boolean> {
  try {
    const response = await fetch(`${TAVUS_API_BASE}/v2/replicas`, {
      method: 'GET',
      headers: {
        'x-api-key': TAVUS_API_KEY,
        'Content-Type': 'application/json',
      },
    });

    return response.ok;
  } catch (error) {
    console.error('Error validating Tavus connection:', error);
    return false;
  }
}

// Get supported languages for therapy sessions - Updated to match your requirements
export function getSupportedTherapyLanguages() {
  return [
    { code: 'english', name: 'English', flag: '🇺🇸' },
    { code: 'french', name: 'French', flag: '🇫🇷' },
    { code: 'german', name: 'German', flag: '🇩🇪' },
    { code: 'spanish', name: 'Spanish', flag: '🇪🇸' },
    { code: 'portuguese', name: 'Portuguese', flag: '🇵🇹' },
    { code: 'chinese', name: 'Chinese', flag: '🇨🇳' },
    { code: 'japanese', name: 'Japanese', flag: '🇯🇵' },
    { code: 'hindi', name: 'Hindi', flag: '🇮🇳' },
    { code: 'italian', name: 'Italian', flag: '🇮🇹' },
    { code: 'korean', name: 'Korean', flag: '🇰🇷' },
    { code: 'dutch', name: 'Dutch', flag: '🇳🇱' },
    { code: 'polish', name: 'Polish', flag: '🇵🇱' },
    { code: 'russian', name: 'Russian', flag: '🇷🇺' },
    { code: 'swedish', name: 'Swedish', flag: '🇸🇪' },
    { code: 'turkish', name: 'Turkish', flag: '🇹🇷' },
  ];
}