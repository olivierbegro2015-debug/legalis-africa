import { Body, Button, Container, Head, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  reference?: string
  company?: string
  pieces?: string[]
  last?: boolean
  link?: string
}

/** Reminder text validated by the owner on 7 Dec. 2026; change the wording only with the owner's agreement. */
const DocumentReminder = ({ reference = '', company = '', pieces = [], last = false, link }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Pièces attendues pour votre dossier {reference}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LEGALIS AFRICA</Text>
        <Text style={text}>Bonjour,</Text>
        <Text style={text}>
          Pour avancer sur votre dossier {reference}
          {company ? ` (${company})` : ''}, le cabinet attend encore les pièces suivantes :
        </Text>
        {pieces.map((piece, i) => (
          <Text key={i} style={item}>
            - {piece}
          </Text>
        ))}
        <Text style={text}>Vous pouvez les déposer en quelques minutes depuis votre espace client.</Text>
        {last ? (
          <Text style={text}>Sans ces pièces, le cabinet ne peut pas poursuivre le traitement de votre dossier.</Text>
        ) : null}
        {link ? (
          <Button href={link} style={button}>
            Ouvrir mon espace client
          </Button>
        ) : null}
        <Text style={text}>Si vous les avez déjà transmises, merci de ne pas tenir compte de ce message.</Text>
        <Text style={text}>Cordialement,</Text>
        <Text style={text}>LEGALIS AFRICA</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: DocumentReminder,
  subject: (data: Record<string, any>) => `Pièces attendues pour votre dossier ${String(data['reference'] ?? '')}`.trim(),
  displayName: 'Relance documentaire',
  previewData: { reference: 'LA-000000000000', company: 'Entreprise', pieces: ['Relevés bancaires du mois'], last: false, link: 'https://legalisafrica1.com/auth?retour=%2Fsuivi-mensuel' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { color: '#b08d3c', fontSize: '12px', margin: '0 0 12px' }
const text = { color: '#33415c', fontSize: '14px', lineHeight: '22px' }
const item = { color: '#33415c', fontSize: '14px', lineHeight: '20px', margin: '0 0 4px 12px' }
const button = { backgroundColor: '#0f1f33', color: '#ffffff', borderRadius: '6px', padding: '11px 18px', fontSize: '14px' }
