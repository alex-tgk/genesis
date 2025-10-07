import { useState, useMemo, useEffect } from 'react';
import { ProjectFile } from '@genesis/shared';
import {
  File,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  FileCode,
  FileJson,
  FileText,
  Palette,
} from 'lucide-react';
import { Highlight, themes } from 'prism-react-renderer';
import { draculaTheme } from '../themes/dracula';

interface FileExplorerProps {
  files: ProjectFile[];
}

interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: TreeNode[];
  file?: ProjectFile;
}

const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'json':
      return FileJson;
    case 'md':
    case 'txt':
      return FileText;
    case 'ts':
    case 'tsx':
    case 'js':
    case 'jsx':
    case 'py':
    case 'java':
    case 'go':
    case 'rs':
      return FileCode;
    default:
      return File;
  }
};

const getLanguage = (fileName: string): string => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'py':
      return 'python';
    case 'java':
      return 'java';
    case 'go':
      return 'go';
    case 'rs':
      return 'rust';
    case 'json':
      return 'json';
    case 'md':
      return 'markdown';
    case 'css':
      return 'css';
    case 'html':
      return 'html';
    case 'yml':
    case 'yaml':
      return 'yaml';
    default:
      return 'text';
  }
};

function buildTree(files: ProjectFile[]): TreeNode[] {
  const root: TreeNode[] = [];

  files.forEach((file) => {
    const parts = file.path.split('/').filter(Boolean);
    let currentLevel = root;

    parts.forEach((part, index) => {
      const isLastPart = index === parts.length - 1;
      const existingNode = currentLevel.find((node) => node.name === part);

      if (existingNode) {
        if (!isLastPart && existingNode.children) {
          currentLevel = existingNode.children;
        }
      } else {
        const newNode: TreeNode = {
          name: part,
          path: parts.slice(0, index + 1).join('/'),
          type: isLastPart ? 'file' : 'directory',
          children: isLastPart ? undefined : [],
          file: isLastPart ? file : undefined,
        };

        currentLevel.push(newNode);

        if (!isLastPart && newNode.children) {
          currentLevel = newNode.children;
        }
      }
    });
  });

  return root;
}

function TreeNodeComponent({
  node,
  level = 0,
  onFileSelect,
  selectedPath,
}: {
  node: TreeNode;
  level?: number;
  onFileSelect: (file: ProjectFile) => void;
  selectedPath: string | null;
}) {
  const [isExpanded, setIsExpanded] = useState(level < 2);

  if (node.type === 'file' && node.file) {
    const FileIcon = getFileIcon(node.name);
    const isSelected = selectedPath === node.path;

    return (
      <div
        className={`flex items-center gap-2 py-1.5 px-2 cursor-pointer hover:bg-base-300 transition-colors ${
          isSelected ? 'bg-primary/10 text-primary' : ''
        }`}
        style={{ paddingLeft: `${level * 1.5 + 0.5}rem` }}
        onClick={() => onFileSelect(node.file!)}
      >
        <FileIcon className="w-4 h-4 flex-shrink-0" />
        <span className="text-sm truncate">{node.name}</span>
      </div>
    );
  }

  return (
    <div>
      <div
        className="flex items-center gap-2 py-1.5 px-2 cursor-pointer hover:bg-base-300 transition-colors"
        style={{ paddingLeft: `${level * 1.5 + 0.5}rem` }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 flex-shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 flex-shrink-0" />
        )}
        {isExpanded ? (
          <FolderOpen className="w-4 h-4 flex-shrink-0 text-warning" />
        ) : (
          <Folder className="w-4 h-4 flex-shrink-0 text-warning" />
        )}
        <span className="text-sm font-medium truncate">{node.name}</span>
      </div>
      {isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNodeComponent
              key={child.path}
              node={child}
              level={level + 1}
              onFileSelect={onFileSelect}
              selectedPath={selectedPath}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FileExplorer({ files }: FileExplorerProps) {
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
  const [currentTheme, setCurrentTheme] = useState<'dracula' | 'nightOwl' | 'github' | 'vsDark'>(() => {
    // Load theme from localStorage or default to dracula
    const saved = localStorage.getItem('codeEditorTheme');
    return (saved as any) || 'dracula';
  });

  const tree = useMemo(() => buildTree(files), [files]);

  // Save theme preference to localStorage
  useEffect(() => {
    localStorage.setItem('codeEditorTheme', currentTheme);
  }, [currentTheme]);

  const getTheme = () => {
    switch (currentTheme) {
      case 'dracula':
        return draculaTheme;
      case 'nightOwl':
        return themes.nightOwl;
      case 'github':
        return themes.github;
      case 'vsDark':
        return themes.vsDark;
      default:
        return draculaTheme;
    }
  };

  return (
    <div className="flex h-full">
      {/* File Tree */}
      <div className="w-64 border-r border-base-300 overflow-y-auto bg-base-200">
        <div className="p-3 border-b border-base-300">
          <h3 className="text-sm font-semibold">Files</h3>
          <p className="text-xs text-base-content/50 mt-0.5">
            {files.length} files
          </p>
        </div>
        <div className="py-2">
          {tree.length === 0 ? (
            <div className="p-4 text-center text-xs text-base-content/50">
              No files yet
            </div>
          ) : (
            tree.map((node) => (
              <TreeNodeComponent
                key={node.path}
                node={node}
                onFileSelect={setSelectedFile}
                selectedPath={selectedFile?.path || null}
              />
            ))
          )}
        </div>
      </div>

      {/* File Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {selectedFile ? (
          <>
            {/* File Header */}
            <div className="p-4 border-b border-base-300 bg-base-200">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const FileIcon = getFileIcon(selectedFile.path);
                      return <FileIcon className="w-4 h-4" />;
                    })()}
                    <span className="text-sm font-medium">{selectedFile.path}</span>
                  </div>
                  <p className="text-xs text-base-content/50 mt-1">
                    {selectedFile.type}
                  </p>
                </div>
                {/* Theme Selector */}
                <div className="dropdown dropdown-end">
                  <label tabIndex={0} className="btn btn-sm btn-ghost gap-2">
                    <Palette className="w-4 h-4" />
                    <span className="capitalize">{currentTheme === 'vsDark' ? 'VS Dark' : currentTheme === 'nightOwl' ? 'Night Owl' : currentTheme}</span>
                  </label>
                  <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52 border border-base-300">
                    <li>
                      <button
                        onClick={() => setCurrentTheme('dracula')}
                        className={currentTheme === 'dracula' ? 'active' : ''}
                      >
                        <span className="w-3 h-3 rounded-full bg-purple-600"></span>
                        Dracula
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => setCurrentTheme('nightOwl')}
                        className={currentTheme === 'nightOwl' ? 'active' : ''}
                      >
                        <span className="w-3 h-3 rounded-full bg-blue-900"></span>
                        Night Owl
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => setCurrentTheme('github')}
                        className={currentTheme === 'github' ? 'active' : ''}
                      >
                        <span className="w-3 h-3 rounded-full bg-gray-200"></span>
                        GitHub Light
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => setCurrentTheme('vsDark')}
                        className={currentTheme === 'vsDark' ? 'active' : ''}
                      >
                        <span className="w-3 h-3 rounded-full bg-gray-800"></span>
                        VS Dark
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Code Content with Syntax Highlighting */}
            <div
              className="flex-1 overflow-auto"
              style={{
                backgroundColor: currentTheme === 'dracula' ? '#282a36' :
                                currentTheme === 'github' ? '#ffffff' :
                                currentTheme === 'vsDark' ? '#1e1e1e' :
                                '#011627' // nightOwl background
              }}
            >
              <Highlight
                theme={getTheme()}
                code={selectedFile.content}
                language={getLanguage(selectedFile.path)}
              >
                {({ className, style, tokens, getLineProps, getTokenProps }) => (
                  <pre
                    className={`${className} text-xs p-4 m-0`}
                    style={{ ...style }}
                  >
                    {tokens.map((line, i) => (
                      <div key={i} {...getLineProps({ line })}>
                        <span className="inline-block w-12 text-right pr-4 select-none opacity-50">
                          {i + 1}
                        </span>
                        {line.map((token, key) => (
                          <span key={key} {...getTokenProps({ token })} />
                        ))}
                      </div>
                    ))}
                  </pre>
                )}
              </Highlight>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-base-content/50">
            <div className="text-center">
              <FileCode className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Select a file to view its contents</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
