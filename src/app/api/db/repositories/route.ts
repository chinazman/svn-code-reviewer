import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';

export async function GET() {
  try {
    const db = getDatabase();
    const repositories = await db.getRepositories();
    return NextResponse.json({ repositories });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '获取仓库列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const repo = await request.json();
    const db = getDatabase();
    const id = await db.addRepository(repo);
    return NextResponse.json({ id });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '添加仓库失败' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, updates } = await request.json();
    const db = getDatabase();
    await db.updateRepository(id, updates);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '更新仓库失败' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: '缺少仓库ID' }, { status: 400 });
    }
    
    const db = getDatabase();
    await db.deleteRepository(parseInt(id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Database error:', error);
    return NextResponse.json({ error: '删除仓库失败' }, { status: 500 });
  }
}
