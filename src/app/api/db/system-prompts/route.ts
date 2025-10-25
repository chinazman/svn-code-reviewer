import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';

export async function GET() {
  try {
    const db = getDatabase();
    const prompts = await db.getSystemPrompts();
    return NextResponse.json({ prompts });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '获取系统提示词失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const prompt = await request.json();
    const db = getDatabase();
    const id = await db.addSystemPrompt(prompt);
    return NextResponse.json({ id });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '添加系统提示词失败' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, updates } = await request.json();
    const db = getDatabase();
    await db.updateSystemPrompt(id, updates);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '更新系统提示词失败' }, { status: 500 });
  }
}
