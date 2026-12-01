import { useEffect, useState } from 'react';
import { getApiHealth } from '../services/api.js';

export function useApiHealth() {
  const [health, setHealth] = useState({ status: 'loading', message: '' });

  useEffect(() => {
    let active = true;

    getApiHealth()
      .then((result) => {
        if (active) {
          setHealth({ status: 'online', message: result.message });
        }
      })
      .catch((error) => {
        if (active) {
          setHealth({ status: 'offline', message: error.message });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return health;
}
