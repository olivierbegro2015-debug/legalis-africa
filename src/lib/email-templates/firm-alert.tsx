import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  title?: string
  lines?: string[]
  link?: string
}

/** Internal notice to the firm: always sent to the address the owner confirmed, never to a client. */
const FirmAlert = ({ title = 'Nouvelle activité sur le site', lines = [], link }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>{title}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LEGALIS AFRICA</Text>
        <Heading style={heading}>{title}</Heading>
        {lines.map((line, i) => (
          <Text key={i} style={text}>
            {line}
          </Text>
        ))}
        {link ? (
          <Button href={link} style={button}>
            Ouvrir dans l’espace du cabinet
          </Button>
        ) : null}
        <Text style={note}>Alerte automatique. Le détail reste dans l’espace sécurisé du cabinet.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: FirmAlert,
  subject: (data: Record<string, any>) => String(data['title'] ?? 'Nouvelle activité sur le site'),
  displayName: 'Alerte du cabinet',
  to: 'olivier.begro@legalisafrica1.com',
  previewData: {
    title: 'Nouvelle demande de mission LA-2026-0001',
    lines: ['Prestation : Consultation juridique', 'Entreprise : Exemple SARL', 'Objet : Revue d’un contrat commercial'],
    link: 'https://new-home-for-apps.lovable.app/tri',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { color: '#b08d3c', fontSize: '12px', letterSpacing: '2px', margin: '0 0 12px' }
const heading = { color: '#0f1f33', fontSize: '20px', margin: '0 0 16px' }
const text = { color: '#33415c', fontSize: '14px', lineHeight: '22px', margin: '0 0 6px' }
const button = { backgroundColor: '#0f1f33', color: '#ffffff', borderRadius: '6px', padding: '11px 18px', fontSize: '14px', marginTop: '14px' }
const note = { color: '#7a8499', fontSize: '12px', marginTop: '22px' }
