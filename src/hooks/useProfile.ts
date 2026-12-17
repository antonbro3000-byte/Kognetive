import { useState } from 'react';
import { storage } from '../services/storage';
import type { Profile } from '../types';
export function useProfile() { const [profile, setProfile] = useState(storage.getProfile); const save = (next: Profile) => { if (!storage.saveProfile(next)) return false; setProfile(next); return true; }; return { profile, save }; }
