import type { ImageSourcePropType } from 'react-native';

export interface OnboardingSlide {
  id: string;
  eyebrow: string;
  heading: string;
  body: string;
  announcement: string;
  surface: string;
  image: ImageSourcePropType;
}

export const onboardingSlides: readonly OnboardingSlide[] = [
  {
    id: 'rescue-surplus',
    eyebrow: 'LESS WASTE, MORE GOOD',
    heading: 'Rescue Surplus\nMeals',
    body: 'Share fresh extra meals with neighbors and shelters in seconds.',
    announcement: 'Rescue Surplus Meals',
    surface: '#EAF0DE',
    image: require('./assets/banner-rescue.png'),
  },
  {
    id: 'good-food',
    eyebrow: 'A LITTLE CLOSER',
    heading: 'Good food.\nCloser together.',
    body: 'Bring neighbors and shelters together through the simple act of sharing.',
    announcement: 'Good food. Closer together.',
    surface: '#F0E8DA',
    image: require('./assets/banner-good-food.png'),
  },
  {
    id: 'happy-pets',
    eyebrow: 'MEET YOUR COMPANIONS',
    heading: 'Small acts.\nHappy pets.',
    body: 'Meet your puppy, bunny and penguin companions. Make room for a little more kindness.',
    announcement: 'Small acts. Happy pets.',
    surface: '#E8ECDC',
    image: require('./assets/banner-happy-pets.png'),
  },
];
