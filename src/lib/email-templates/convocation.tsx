import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  company?: string
  kind?: string
  day?: string
  time?: string
  place?: string
  agenda?: string[]
  convener?: string
}

/** Notice of a meeting, in French, built only from what the client entered for the decision. */
const Convocation = ({ company, kind = 'Réunion', day, time, place, agenda = [], convener }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>{`Convocation — ${kind}${day ? ` du ${day}` : ''}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>{company || 'Convocation'}</Text>
        <Heading style={heading}>Convocation — {kind}</Heading>
        <Text style={text}>Madame, Monsieur,</Text>
        <Text style={text}>Vous êtes convoqué(e) à la réunion qui se tiendra :</Text>
        <Text style={text}>
          <strong>Date :</strong> {day || 'à préciser'}
          <br />
          <strong>Heure :</strong> {time || 'à préciser'}
          <br />
          <strong>Lieu :</strong> {place || 'à préciser'}
        </Text>
        <Text style={text}>
          <strong>Ordre du jour :</strong>
        </Text>
        {agenda.map((item, i) => (
          <Text key={i} style={item_}>
            {i + 1}. {item}
          </Text>
        ))}
        <Text style={text}>
          Si vous ne pouvez assister à la réunion, vous pouvez vous y faire représenter dans les conditions prévues par
          la loi et les statuts.
        </Text>
        {convener ? <Text style={text}>{convener}</Text> : null}
        <Hr />
        <Text style={note}>
          Message envoyé par voie électronique{company ? ` pour ${company}` : ''} depuis son espace LEGALIS AFRICA. Il
          ne remplace pas la convocation dans les formes prévues par la loi et les statuts de la société. Pour toute
          question, répondez à cet e-mail.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Convocation,
  subject: (data: Record<string, any>) =>
    `Convocation — ${data['kind'] ?? 'Réunion'}${data['day'] ? ` du ${data['day']}` : ''}${data['company'] ? ` — ${data['company']}` : ''}`,
  displayName: 'Convocation à une réunion',
  previewData: {
    company: 'Exemple SARL',
    kind: 'Assemblée générale ordinaire',
    day: '15 juin 2027',
    time: '10 h 00',
    place: 'Siège social, Abidjan',
    agenda: ['Approbation des comptes de l’exercice', 'Affectation du résultat'],
    convener: 'Awa Exemple, gérante',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { color: '#b08d3c', fontSize: '12px', letterSpacing: '2px', margin: '0 0 12px', textTransform: 'uppercase' as const }
const heading = { color: '#0f1f33', fontSize: '20px', margin: '0 0 16px' }
const text = { color: '#33415c', fontSize: '14px', lineHeight: '22px', margin: '0 0 12px' }
const item_ = { color: '#33415c', fontSize: '14px', lineHeight: '22px', margin: '0 0 4px 12px' }
const note = { color: '#7a8499', fontSize: '12px', lineHeight: '18px', marginTop: '14px' }
