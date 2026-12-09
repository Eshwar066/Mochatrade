import { useEffect } from 'react';
import { useAppStore } from '@mochatrade/core';
import { useRouter } from 'expo-router';

export default function SignOutScreen() {
  const { clearProfile } = useAppStore();
  const router = useRouter();

  useEffect(() => {
    clearProfile();
    router.replace('/(auth)/login');
  }, [clearProfile, router]);

  return null;
}