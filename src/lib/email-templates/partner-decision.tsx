import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { COMPANY } from '@/lib/legal'

interface Props {
  decision?: 'accepted' | 'revoked'
  name?: string
  organisation?: string
  link?: string
}

const PartnerDecision = ({ decision = 'revoked', name, organisation, link }: Props) => {
  const accepted = decision === 'accepted'
  const title = accepted ? 'Votre accès partenaire est accepté' : 'Votre accès partenaire a été retiré'
  return (
    <Html lang="fr" dir="ltr">
      <Head />
      <Preview>{title} — LEGALIS AFRICA</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>LEGALIS AFRICA</Text>
          <Heading style={heading}>{title}</Heading>
          <Text style={text}>{name ? `Bonjour ${name},` : 'Bonjour,'}</Text>
          {organisation ? <Text style={text}>Organisation : {organisation}</Text> : null}
          <Text style={text}>
            {accepted
              ? 'Le cabinet a accepté votre demande d’accès à l’espace partenaires. Vous pouvez vous connecter avec votre compte habituel, recommander une entreprise avec l’accord préalable de la personne concernée et suivre vos propres recommandations.'
              : 'Le cabinet a retiré votre accès à l’espace partenaires. Vous ne pouvez plus transmettre de nouvelles recommandations ni consulter les recommandations précédentes dans cet espace. Cette décision concerne uniquement votre accès partenaire ; elle ne supprime pas votre compte.'}
          </Text>
          <Text style={text}>
            {accepted
              ? 'Cet accès ne vous autorise pas à consulter les dossiers des clients ni à représenter le cabinet. Il ne constitue pas un engagement de rémunération, d’exclusivité ou de prise en charge d’une recommandation. Chaque demande reste soumise à l’examen du cabinet.'
              : 'Ce message ne préjuge pas du traitement des demandes déjà reçues ni des éventuels accords conclus séparément. Aucun motif de retrait n’est déduit automatiquement.'}
          </Text>
          {accepted && link ? <Button href={link} style={button}>Accéder à mon espace partenaire</Button> : null}
          <Text style={text}>Pour toute question, contactez le cabinet à {COMPANY.email}.</Text>
          <Text style={note}>Notification de la décision du cabinet. Aucun dossier client n’est joint à cet e-mail.</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: PartnerDecision,
  subject: (data: Record<string, any>) => data['decision'] === 'accepted'
    ? 'LEGALIS AFRICA — Votre accès partenaire est accepté'
    : 'LEGALIS AFRICA — Votre accès partenaire a été retiré',
  displayName: 'Décision d’accès partenaire',
  previewData: { decision: 'accepted', name: 'Interlocuteur partenaire', organisation: 'Organisation partenaire', link: 'https://new-home-for-apps.lovable.app/espace-partenaire' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { color: '#b08d3c', fontSize: '12px', margin: '0 0 12px' }
const heading = { color: '#0f1f33', fontSize: '20px', margin: '0 0 16px' }
const text = { color: '#33415c', fontSize: '14px', lineHeight: '22px' }
const button = { backgroundColor: '#0f1f33', color: '#ffffff', borderRadius: '6px', padding: '11px 18px', fontSize: '14px' }
const note = { color: '#7a8499', fontSize: '12px', marginTop: '22px' }