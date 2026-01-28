'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

// テトリミノの形状定義
const TETROMINOS = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    color: '#00f0f0'
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    color: '#0000f0'
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ],
    color: '#f0a000'
  },
  O: {
    shape: [
      [1, 1],
      [1, 1]
    ],
    color: '#f0f000'
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ],
    color: '#00f000'
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    color: '#a000f0'
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ],
    color: '#f00000'
  }
};

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const CELL_SIZE = 30;

type TetrominoType = keyof typeof TETROMINOS;
type Board = (string | null)[][];

interface Position {
  x: number;
  y: number;
}

interface Piece {
  type: TetrominoType;
  shape: number[][];
  position: Position;
  color: string;
}

// 空のボードを作成
const createEmptyBoard = (): Board => {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array(BOARD_WIDTH).fill(null)
  );
};

// ランダムなテトリミノを生成
const getRandomTetromino = (): TetrominoType => {
  const types = Object.keys(TETROMINOS) as TetrominoType[];
  return types[Math.floor(Math.random() * types.length)];
};

// 新しいピースを作成
const createPiece = (type: TetrominoType): Piece => {
  const tetromino = TETROMINOS[type];
  return {
    type,
    shape: tetromino.shape,
    position: { x: Math.floor(BOARD_WIDTH / 2) - Math.floor(tetromino.shape[0].length / 2), y: 0 },
    color: tetromino.color
  };
};

export default function TetrisPage() {
  const [board, setBoard] = useState<Board>(createEmptyBoard());
  const [currentPiece, setCurrentPiece] = useState<Piece | null>(null);
  const [nextPiece, setNextPiece] = useState<TetrominoType>(getRandomTetromino());
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // 衝突判定
  const checkCollision = useCallback((piece: Piece, board: Board, offsetX = 0, offsetY = 0): boolean => {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const newX = piece.position.x + x + offsetX;
          const newY = piece.position.y + y + offsetY;

          if (
            newX < 0 ||
            newX >= BOARD_WIDTH ||
            newY >= BOARD_HEIGHT ||
            (newY >= 0 && board[newY][newX] !== null)
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }, []);

  // ピースを固定してボードに追加
  const mergePieceToBoard = useCallback((piece: Piece, board: Board): Board => {
    const newBoard = board.map(row => [...row]);
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const boardY = piece.position.y + y;
          const boardX = piece.position.x + x;
          if (boardY >= 0) {
            newBoard[boardY][boardX] = piece.color;
          }
        }
      }
    }
    return newBoard;
  }, []);

  // ライン消去
  const clearLines = useCallback((board: Board): { newBoard: Board; linesCleared: number } => {
    let linesCleared = 0;
    const newBoard = board.filter(row => {
      if (row.every(cell => cell !== null)) {
        linesCleared++;
        return false;
      }
      return true;
    });

    while (newBoard.length < BOARD_HEIGHT) {
      newBoard.unshift(Array(BOARD_WIDTH).fill(null));
    }

    return { newBoard, linesCleared };
  }, []);

  // ピースを回転
  const rotatePiece = useCallback((piece: Piece): number[][] => {
    const newShape: number[][] = [];
    const size = piece.shape.length;

    for (let x = 0; x < size; x++) {
      newShape[x] = [];
      for (let y = size - 1; y >= 0; y--) {
        newShape[x][size - 1 - y] = piece.shape[y][x];
      }
    }

    return newShape;
  }, []);

  // ピースを移動
  const movePiece = useCallback((dx: number, dy: number) => {
    if (!currentPiece || gameOver || isPaused) return;

    if (!checkCollision(currentPiece, board, dx, dy)) {
      setCurrentPiece({
        ...currentPiece,
        position: {
          x: currentPiece.position.x + dx,
          y: currentPiece.position.y + dy
        }
      });
    } else if (dy > 0) {
      // 下に移動できない場合、ピースを固定
      const newBoard = mergePieceToBoard(currentPiece, board);
      const { newBoard: clearedBoard, linesCleared } = clearLines(newBoard);

      setBoard(clearedBoard);
      setScore(prev => prev + linesCleared * 100);

      // 次のピースを生成
      const newPiece = createPiece(nextPiece);

      // ゲームオーバーチェック
      if (checkCollision(newPiece, clearedBoard)) {
        setGameOver(true);
        if (gameLoopRef.current) {
          clearInterval(gameLoopRef.current);
        }
      } else {
        setCurrentPiece(newPiece);
        setNextPiece(getRandomTetromino());
      }
    }
  }, [currentPiece, board, gameOver, isPaused, checkCollision, mergePieceToBoard, clearLines, nextPiece]);

  // ピースを回転
  const rotate = useCallback(() => {
    if (!currentPiece || gameOver || isPaused) return;

    const rotatedShape = rotatePiece(currentPiece);
    const rotatedPiece = { ...currentPiece, shape: rotatedShape };

    if (!checkCollision(rotatedPiece, board)) {
      setCurrentPiece(rotatedPiece);
    }
  }, [currentPiece, board, gameOver, isPaused, rotatePiece, checkCollision]);

  // ハードドロップ
  const hardDrop = useCallback(() => {
    if (!currentPiece || gameOver || isPaused) return;

    let dropDistance = 0;
    while (!checkCollision(currentPiece, board, 0, dropDistance + 1)) {
      dropDistance++;
    }

    const droppedPiece = {
      ...currentPiece,
      position: {
        x: currentPiece.position.x,
        y: currentPiece.position.y + dropDistance
      }
    };

    const newBoard = mergePieceToBoard(droppedPiece, board);
    const { newBoard: clearedBoard, linesCleared } = clearLines(newBoard);

    setBoard(clearedBoard);
    setScore(prev => prev + linesCleared * 100 + dropDistance * 2);

    const newPiece = createPiece(nextPiece);

    if (checkCollision(newPiece, clearedBoard)) {
      setGameOver(true);
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    } else {
      setCurrentPiece(newPiece);
      setNextPiece(getRandomTetromino());
    }
  }, [currentPiece, board, gameOver, isPaused, checkCollision, mergePieceToBoard, clearLines, nextPiece]);

  // キーボード操作
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameOver) return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          movePiece(-1, 0);
          break;
        case 'ArrowRight':
          e.preventDefault();
          movePiece(1, 0);
          break;
        case 'ArrowDown':
          e.preventDefault();
          movePiece(0, 1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          rotate();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
        case 'p':
        case 'P':
          e.preventDefault();
          setIsPaused(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [movePiece, rotate, hardDrop, gameOver]);

  // ゲームループ
  useEffect(() => {
    if (!gameOver && !isPaused) {
      gameLoopRef.current = setInterval(() => {
        movePiece(0, 1);
      }, 1000);
    }

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [movePiece, gameOver, isPaused]);

  // ゲーム初期化
  useEffect(() => {
    if (!currentPiece && !gameOver) {
      setCurrentPiece(createPiece(nextPiece));
      setNextPiece(getRandomTetromino());
    }
  }, [currentPiece, gameOver, nextPiece]);

  // ゲームをリセット
  const resetGame = () => {
    setBoard(createEmptyBoard());
    setCurrentPiece(null);
    setNextPiece(getRandomTetromino());
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
  };

  // ボードを描画
  const renderBoard = () => {
    const displayBoard = board.map(row => [...row]);

    if (currentPiece) {
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x]) {
            const boardY = currentPiece.position.y + y;
            const boardX = currentPiece.position.x + x;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              displayBoard[boardY][boardX] = currentPiece.color;
            }
          }
        }
      }
    }

    return displayBoard;
  };

  // Next ピースを描画
  const renderNextPiece = () => {
    const nextShape = TETROMINOS[nextPiece].shape;
    const nextColor = TETROMINOS[nextPiece].color;

    return (
      <div className="inline-block">
        {nextShape.map((row, y) => (
          <div key={y} style={{ display: 'flex' }}>
            {row.map((cell, x) => (
              <div
                key={x}
                style={{
                  width: '20px',
                  height: '20px',
                  backgroundColor: cell ? nextColor : 'transparent',
                  border: cell ? '1px solid rgba(255,255,255,0.1)' : 'none'
                }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  };

  const displayBoard = renderBoard();

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#1a1a2e',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        display: 'flex',
        gap: '30px',
        alignItems: 'flex-start'
      }}>
        {/* メインゲームエリア */}
        <div>
          <h1 style={{
            color: '#00f0f0',
            textAlign: 'center',
            marginBottom: '20px',
            fontSize: '2.5rem',
            fontWeight: 'bold',
            textShadow: '0 0 10px rgba(0,240,240,0.5)'
          }}>
            TETRIS
          </h1>

          <div style={{
            border: '3px solid #00f0f0',
            boxShadow: '0 0 20px rgba(0,240,240,0.3)',
            position: 'relative'
          }}>
            {displayBoard.map((row, y) => (
              <div key={y} style={{ display: 'flex' }}>
                {row.map((cell, x) => (
                  <div
                    key={x}
                    style={{
                      width: `${CELL_SIZE}px`,
                      height: `${CELL_SIZE}px`,
                      backgroundColor: cell || '#0f0f1e',
                      border: '1px solid rgba(255,255,255,0.1)',
                      boxSizing: 'border-box'
                    }}
                  />
                ))}
              </div>
            ))}

            {gameOver && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                backgroundColor: 'rgba(0,0,0,0.9)',
                padding: '30px',
                borderRadius: '10px',
                textAlign: 'center',
                border: '2px solid #f00000'
              }}>
                <div style={{ color: '#f00000', fontSize: '2rem', fontWeight: 'bold', marginBottom: '20px' }}>
                  GAME OVER
                </div>
                <button
                  onClick={resetGame}
                  style={{
                    backgroundColor: '#00f0f0',
                    color: '#1a1a2e',
                    border: 'none',
                    padding: '10px 30px',
                    fontSize: '1.2rem',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  RESTART
                </button>
              </div>
            )}

            {isPaused && !gameOver && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                backgroundColor: 'rgba(0,0,0,0.9)',
                padding: '30px',
                borderRadius: '10px',
                textAlign: 'center',
                border: '2px solid #00f0f0'
              }}>
                <div style={{ color: '#00f0f0', fontSize: '2rem', fontWeight: 'bold' }}>
                  PAUSED
                </div>
                <div style={{ color: '#fff', marginTop: '10px' }}>
                  Press P to resume
                </div>
              </div>
            )}
          </div>
        </div>

        {/* サイドパネル */}
        <div style={{
          minWidth: '200px'
        }}>
          <div style={{
            backgroundColor: '#16213e',
            padding: '20px',
            borderRadius: '10px',
            marginBottom: '20px',
            border: '2px solid #00f0f0',
            boxShadow: '0 0 15px rgba(0,240,240,0.2)'
          }}>
            <h2 style={{
              color: '#00f0f0',
              marginBottom: '15px',
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}>
              SCORE
            </h2>
            <div style={{
              color: '#fff',
              fontSize: '2rem',
              fontWeight: 'bold',
              textAlign: 'center'
            }}>
              {score}
            </div>
          </div>

          <div style={{
            backgroundColor: '#16213e',
            padding: '20px',
            borderRadius: '10px',
            marginBottom: '20px',
            border: '2px solid #00f0f0',
            boxShadow: '0 0 15px rgba(0,240,240,0.2)'
          }}>
            <h2 style={{
              color: '#00f0f0',
              marginBottom: '15px',
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}>
              NEXT
            </h2>
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: '80px'
            }}>
              {renderNextPiece()}
            </div>
          </div>

          <div style={{
            backgroundColor: '#16213e',
            padding: '20px',
            borderRadius: '10px',
            border: '2px solid #00f0f0',
            boxShadow: '0 0 15px rgba(0,240,240,0.2)'
          }}>
            <h2 style={{
              color: '#00f0f0',
              marginBottom: '15px',
              fontSize: '1.3rem',
              fontWeight: 'bold'
            }}>
              CONTROLS
            </h2>
            <div style={{ color: '#fff', fontSize: '0.9rem', lineHeight: '1.8' }}>
              <div><strong>←/→:</strong> Move</div>
              <div><strong>↓:</strong> Soft Drop</div>
              <div><strong>↑:</strong> Rotate</div>
              <div><strong>Space:</strong> Hard Drop</div>
              <div><strong>P:</strong> Pause</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
