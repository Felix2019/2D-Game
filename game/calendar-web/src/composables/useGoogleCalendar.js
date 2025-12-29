import { ref } from 'vue';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || '';
const SCOPES = 'https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/calendar.events';
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest';

const gapiLoaded = ref(false);
const gisLoaded = ref(false);
const statusMessage = ref('');
const isSignedIn = ref(false);
const profileEmail = ref('');

let tokenClient;

const loadScript = (src) =>
  new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Konnte ${src} nicht laden`));
    document.head.append(script);
  });

const initClient = async () => {
  if (!CLIENT_ID || !API_KEY) {
    throw new Error('Bitte VITE_GOOGLE_CLIENT_ID und VITE_GOOGLE_API_KEY konfigurieren.');
  }

  if (!gapiLoaded.value) {
    await loadScript('https://apis.google.com/js/api.js');
    await new Promise((resolve) => window.gapi.load('client', resolve));
    await window.gapi.client.init({
      apiKey: API_KEY,
      discoveryDocs: [DISCOVERY_DOC],
    });
    gapiLoaded.value = true;
  }

  if (!gisLoaded.value) {
    await loadScript('https://accounts.google.com/gsi/client');
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error) {
          statusMessage.value = resp.error;
          return;
        }
        isSignedIn.value = true;
        statusMessage.value = 'Verbunden';
        if (window.gapi.client?.getToken()?.access_token) {
          fetchProfileEmail();
        }
      },
    });
    gisLoaded.value = true;
  }
};

const fetchProfileEmail = async () => {
  try {
    const response = await window.gapi.client.request({
      path: 'https://www.googleapis.com/oauth2/v2/userinfo',
    });
    profileEmail.value = response.result?.email || '';
  } catch (error) {
    statusMessage.value = 'Konnte Profil nicht laden';
    console.error(error);
  }
};

export function useGoogleCalendar() {
  const connecting = ref(false);

  const connect = async () => {
    connecting.value = true;
    statusMessage.value = 'Verbinde…';
    try {
      await initClient();
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (error) {
      statusMessage.value = error.message;
      console.error(error);
    } finally {
      connecting.value = false;
    }
  };

  const listEvents = async (timeMin, timeMax) => {
    if (!isSignedIn.value) throw new Error('Bitte zuerst verbinden.');
    const response = await window.gapi.client.calendar.events.list({
      calendarId: 'primary',
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
      showDeleted: false,
    });
    return response.result.items || [];
  };

  const insertEvent = async ({ summary, description, start, end }) => {
    if (!isSignedIn.value) throw new Error('Bitte zuerst verbinden.');
    const response = await window.gapi.client.calendar.events.insert({
      calendarId: 'primary',
      resource: {
        summary,
        description,
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
      },
    });
    return response.result;
  };

  return {
    connect,
    listEvents,
    insertEvent,
    connecting,
    isSignedIn,
    profileEmail,
    statusMessage,
  };
}
