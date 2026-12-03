import type { IconName } from '@/components/agro/ui';

export const genericDeviceImage: number = require('@/assets/images/agro/devices/generic-farm-device.webp');

export const pluginEquipment: { name: string; icon: IconName; image: number }[] = [
  {
    name: 'Crop scouting and mapping drone',
    icon: 'airplane-outline',
    image: require('@/assets/images/agro/devices/crop-scouting-mapping-drone.webp'),
  },
  {
    name: 'Crop-spraying drone',
    icon: 'airplane-outline',
    image: require('@/assets/images/agro/devices/crop-spraying-drone.webp'),
  },
  {
    name: 'Autonomous tractor',
    icon: 'car-outline',
    image: require('@/assets/images/agro/devices/autonomous-tractor.webp'),
  },
  {
    name: 'Autonomous field rover',
    icon: 'navigate-circle-outline',
    image: require('@/assets/images/agro/devices/autonomous-field-rover.webp'),
  },
  {
    name: 'Robotic weeder',
    icon: 'leaf-outline',
    image: require('@/assets/images/agro/devices/robotic-weeder.webp'),
  },
  {
    name: 'Robotic planter',
    icon: 'leaf-outline',
    image: require('@/assets/images/agro/devices/robotic-planter.webp'),
  },
  {
    name: 'Robotic harvester',
    icon: 'construct-outline',
    image: require('@/assets/images/agro/devices/robotic-harvester.webp'),
  },
  {
    name: 'Robotic livestock feeder',
    icon: 'restaurant-outline',
    image: require('@/assets/images/agro/devices/robotic-livestock-feeder.webp'),
  },
  {
    name: 'Robotic feed pusher',
    icon: 'construct-outline',
    image: require('@/assets/images/agro/devices/robotic-feed-pusher.webp'),
  },
  {
    name: 'Robotic milking system',
    icon: 'beaker-outline',
    image: require('@/assets/images/agro/devices/robotic-milking-system.webp'),
  },
  {
    name: 'Soil moisture and temperature probe',
    icon: 'thermometer-outline',
    image: require('@/assets/images/agro/devices/soil-moisture-temperature-probe.webp'),
  },
  {
    name: 'Soil pH meter',
    icon: 'flask-outline',
    image: require('@/assets/images/agro/devices/soil-ph-meter.webp'),
  },
  {
    name: 'Soil electrical conductivity meter',
    icon: 'flash-outline',
    image: require('@/assets/images/agro/devices/soil-electrical-conductivity-meter.webp'),
  },
  {
    name: 'Farm weather station',
    icon: 'partly-sunny-outline',
    image: require('@/assets/images/agro/devices/farm-weather-station.webp'),
  },
  {
    name: 'Irrigation controller',
    icon: 'water-outline',
    image: require('@/assets/images/agro/devices/irrigation-controller.webp'),
  },
  {
    name: 'Smart water valve',
    icon: 'water-outline',
    image: require('@/assets/images/agro/devices/smart-water-valve.webp'),
  },
  {
    name: 'Greenhouse climate controller',
    icon: 'thermometer-outline',
    image: require('@/assets/images/agro/devices/greenhouse-climate-controller.webp'),
  },
  {
    name: 'Livestock activity collar',
    icon: 'paw-outline',
    image: require('@/assets/images/agro/devices/livestock-activity-collar.webp'),
  },
  {
    name: 'Electronic ear tag reader',
    icon: 'pricetag-outline',
    image: require('@/assets/images/agro/devices/electronic-ear-tag-reader.webp'),
  },
  {
    name: 'Livestock weighing scale',
    icon: 'speedometer-outline',
    image: require('@/assets/images/agro/devices/livestock-weighing-scale.webp'),
  },
  {
    name: 'Farm monitoring camera',
    icon: 'videocam-outline',
    image: require('@/assets/images/agro/devices/farm-monitoring-camera.webp'),
  },
  {
    name: 'Wildlife camera',
    icon: 'camera-outline',
    image: require('@/assets/images/agro/devices/wildlife-camera.webp'),
  },
  {
    name: 'Equipment asset tracker',
    icon: 'location-outline',
    image: require('@/assets/images/agro/devices/equipment-asset-tracker.webp'),
  },
  {
    name: 'Tractor guidance display',
    icon: 'map-outline',
    image: require('@/assets/images/agro/devices/tractor-guidance-display.webp'),
  },
  {
    name: 'Precision GNSS receiver',
    icon: 'radio-outline',
    image: require('@/assets/images/agro/devices/precision-gnss-receiver.webp'),
  },
  {
    name: 'Grain moisture meter',
    icon: 'water-outline',
    image: require('@/assets/images/agro/devices/grain-moisture-meter.webp'),
  },
  {
    name: 'Cold-storage temperature logger',
    icon: 'snow-outline',
    image: require('@/assets/images/agro/devices/cold-storage-temperature-logger.webp'),
  },
];

export const equipment = [
  ...pluginEquipment,
  { name: 'Other equipment', icon: 'hardware-chip-outline' as const, image: genericDeviceImage },
];
