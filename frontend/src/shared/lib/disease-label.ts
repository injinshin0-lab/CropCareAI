const DISEASE_LABELS: Record<string, string> = {
  'leaf blight': '잎마름병(Leaf Blight)',
  '잎마름병': '잎마름병(Leaf Blight)',
  'powdery mildew': '흰가루병(Powdery Mildew)',
  '흰가루병': '흰가루병(Powdery Mildew)',
  'bacterial spot': '세균성 점무늬병(Bacterial Spot)',
  '세균성 점무늬병': '세균성 점무늬병(Bacterial Spot)',
  'anthracnose': '탄저병(Anthracnose)',
  '탄저병': '탄저병(Anthracnose)',
  'leaf curl': '잎말림병(Leaf Curl)',
  '잎말림병': '잎말림병(Leaf Curl)',
  'downy mildew': '노균병(Downy Mildew)',
  '노균병': '노균병(Downy Mildew)',
  'angular leaf spot': '점각반점병(Angular Leaf Spot)',
  '점각반점병': '점각반점병(Angular Leaf Spot)',
  'a tomato leaf with bacterial spot': '토마토 세균성 점무늬병(Bacterial Spot)',
  'a tomato leaf with early blight': '토마토 겹무늬병(Early Blight)',
  'a tomato leaf with late blight': '토마토 잎마름병(Late Blight)',
  'a tomato leaf with leaf mold': '토마토 잎곰팡이병(Leaf Mold)',
  'a tomato leaf with septoria leaf spot': '토마토 점무늬병(Septoria Leaf Spot)',
  'a tomato leaf with two-spotted spider mite': '토마토 응애 피해(Two-Spotted Spider Mite)',
  'a tomato leaf with target spot': '토마토 표적무늬병(Target Spot)',
  'a tomato leaf with tomato mosaic virus': '토마토 모자이크바이러스병(Tomato Mosaic Virus)',
  'a tomato leaf with tomato yellow leaf curl virus': '토마토 황화잎말림바이러스병(Tomato Yellow Leaf Curl Virus)',
  'a healthy tomato leaf': '건강한 토마토 잎(Healthy)',
};

export function formatDiseaseLabel(label: string) {
  const normalizedLabel = label.trim();
  const mappedLabel = DISEASE_LABELS[normalizedLabel.toLowerCase()] ?? DISEASE_LABELS[normalizedLabel];

  if (mappedLabel) {
    return mappedLabel;
  }

  return normalizedLabel;
}
