import { createContext, useContext } from 'react';
import { previewMeals as missions, type PreviewMeal as Mission } from '@/shared/previewMeals';

export { missions, type Mission };

export const MissionContext = createContext<Mission>(missions[0]);
export const useMission = () => useContext(MissionContext);

export const missionRunKey = (id: string) => 'kindbite.volunteer.run.v1.' + id;
