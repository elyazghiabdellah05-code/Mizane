import React, { useState } from 'react';
import { View } from 'react-native';
import { SectionTitle, Row } from './ProfileParts';
import AboutModal from './AboutModal';

export default function AboutSection() {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <SectionTitle>À propos</SectionTitle>
      <Row label="À propos de Mizane" value="Version, équipe, licences" onPress={() => setOpen(true)} chevron />
      <AboutModal visible={open} onClose={() => setOpen(false)} />
    </View>
  );
}
