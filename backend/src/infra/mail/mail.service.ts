import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { AppConfigService } from '../../config/app-config.service';
import {
  loyaltyCardEmail,
  loginCodeEmail,
  orderPlacedCustomerEmail,
  orderPlacedOwnerEmail,
  passwordResetEmail,
  verificationCodeEmail,
  type OrderEmailData,
} from './mail.templates';

interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

/**
 * Единая точка отправки писем.
 * Если SMTP не настроен — письмо печатается в лог (dev-режим).
 */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: AppConfigService) {}

  onModuleInit(): void {
    const { host, port, secure, user, password } = this.config.mail;
    if (!host) {
      this.logger.warn('SMTP_HOST не задан: письма будут выводиться в лог');
      return;
    }
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user ? { user, pass: password ?? '' } : undefined,
    });
    this.logger.log(`SMTP настроен: ${host}:${port}`);
  }

  async send(to: string, content: EmailContent): Promise<void> {
    try {
      if (!this.transporter) {
        this.logger.log(
          `[DEV MAIL] to=${to} subject="${content.subject}"\n${content.text}`,
        );
        return;
      }
      await this.transporter.sendMail({
        from: this.config.mail.from,
        to,
        subject: content.subject,
        html: content.html,
        text: content.text,
      });
    } catch (error) {
      // Письмо не должно ломать бизнес-операцию: логируем и продолжаем.
      this.logger.error(
        `Не удалось отправить письмо на ${to}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async sendVerificationCode(to: string, code: string): Promise<void> {
    await this.send(
      to,
      verificationCodeEmail(code, this.config.emailCodeTtlMinutes),
    );
  }

  async sendLoginCode(to: string, code: string): Promise<void> {
    await this.send(to, loginCodeEmail(code, this.config.emailCodeTtlMinutes));
  }

  async sendPasswordReset(to: string, resetUrl: string): Promise<void> {
    await this.send(
      to,
      passwordResetEmail(resetUrl, this.config.passwordResetTtlMinutes),
    );
  }

  async sendOrderToCustomer(to: string, order: OrderEmailData): Promise<void> {
    await this.send(to, orderPlacedCustomerEmail(order));
  }

  async sendOrderToOwner(order: OrderEmailData): Promise<void> {
    await this.send(this.config.mail.ownerEmail, orderPlacedOwnerEmail(order));
  }

  async sendLoyaltyCard(
    to: string,
    cardNumber: string,
    customerName: string,
  ): Promise<void> {
    await this.send(to, loyaltyCardEmail(cardNumber, customerName));
  }
}
