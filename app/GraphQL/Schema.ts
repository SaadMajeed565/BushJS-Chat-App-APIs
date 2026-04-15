import { buildSchema } from 'graphql';
import { chatRootValue } from './Resolvers/ChatResolver';

export const schema = buildSchema(`
  type User {
    id: ID!
    name: String!
    email: String!
  }

  type Chat {
    id: ID!
    title: String!
    createdBy: ID!
  }

  type Message {
    id: ID!
    chatId: ID!
    userId: ID!
    body: String!
    createdAt: String
  }

  type Query {
    me: User
    myChats: [Chat!]!
    messages(chatId: ID!, cursor: String): [Message!]!
  }

  type Mutation {
    createChat(title: String!): Chat!
    sendMessage(chatId: ID!, body: String!): Message!
  }
`);

export const rootValue = chatRootValue;
