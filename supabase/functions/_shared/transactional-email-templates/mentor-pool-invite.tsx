/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr, Button
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'BSC Ascendency'

interface MentorPoolInviteProps {
  name?: string
  inviteUrl?: string
}

const MentorPoolInviteEmail = ({ name, inviteUrl }: MentorPoolInviteProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>You've been invited to mentor on {SITE_NAME}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>You're invited to {SITE_NAME}!</Heading>
        <Text style={text}>
          Hi {name || 'there'},
        </Text>
        <Text style={text}>
          You have been personally invited to join <strong>{SITE_NAME}</strong> as a mentor.
        </Text>
        <Text style={text}>
          Because She Can has pre-approved your account, meaning you can skip the standard application and review process. We are thrilled to have you join our platform and share your expertise with our mentees.
        </Text>
        <Text style={text}>
          Click the button below to sign in, set up your password, and finish completing your profile:
        </Text>
        
        <Button style={button} href={inviteUrl || '#'}>
          Set up your account →
        </Button>

        <Text style={text}>
          If you have any trouble logging in, please don't hesitate to reach out.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          This message was sent automatically. If you have any questions, you can reply directly to this email and our team will get back to you.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: MentorPoolInviteEmail,
  subject: `You're invited to mentor on ${SITE_NAME}`,
  displayName: 'Mentor pool invitation',
  previewData: { name: 'Sarah', inviteUrl: 'https://example.com/magic-link' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Sora', Arial, sans-serif" }
const container = { padding: '32px 28px', maxWidth: '560px', margin: '0 auto' }
const h1 = { fontSize: '22px', fontWeight: '700' as const, color: '#4B0A2D', margin: '0 0 24px' }
const text = { fontSize: '15px', color: '#333333', lineHeight: '1.6', margin: '0 0 16px' }
const button = { 
  display: 'inline-block', 
  padding: '12px 24px', 
  margin: '8px 0 24px',
  backgroundColor: '#4B0A2D', 
  color: '#ffffff', 
  borderRadius: '4px', 
  fontWeight: '600',
  textDecoration: 'none'
}
const hr = { borderColor: '#e5e5e5', margin: '28px 0 16px' }
const footer = { fontSize: '13px', color: '#888888', lineHeight: '1.5', margin: '0' }
