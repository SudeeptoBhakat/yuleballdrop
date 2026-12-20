import { Amplify } from 'aws-amplify';
import { installCognitoSecretHashFetch } from '@/lib/cognitoSecretHash';

const userPoolId = (import.meta.env.VITE_COGNITO_USER_POOL_ID ?? '').trim();
const userPoolClientId = (import.meta.env.VITE_COGNITO_CLIENT_ID ?? '').trim();
const userPoolClientSecret = (import.meta.env.VITE_COGNITO_CLIENT_SECRET ?? '').trim();

installCognitoSecretHashFetch(userPoolClientId, userPoolClientSecret);

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId,
      userPoolClientId,
      loginWith: {
        email: true,
      },
      signUpVerificationMethod: 'code',
    },
  },
});