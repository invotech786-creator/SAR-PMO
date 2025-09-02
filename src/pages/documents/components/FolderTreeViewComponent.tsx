import * as React from 'react'
import { styled } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ArticleIcon from '@mui/icons-material/Article'
import DeleteIcon from '@mui/icons-material/Delete'
import ImageIcon from '@mui/icons-material/Image'
import AddBoxIcon from '@mui/icons-material/AddBox'
import IndeterminateCheckBoxIcon from '@mui/icons-material/IndeterminateCheckBox'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import VideoCameraBackIcon from '@mui/icons-material/VideoCameraBack'
import { TreeItem, TreeView } from '@mui/x-tree-view'
import { useTranslation } from 'react-i18next'
import Icon from '../../../@core/components/icon'
import DefaultPalette from '../../../@core/theme/palette'

type FileType = 'image' | 'pdf' | 'doc' | 'video' | 'folder' | 'pinned' | 'trash';

interface TreeItemData {
  id: string;
  label: string;
  fileType?: FileType;
  children?: TreeItemData[];
}
const getTreeItems = (t: any): TreeItemData[] => [
  {
    id: '1',
    label: t('Plan'),
    children: [
      {
        id: '1.1',
        label: t('Plans'),
        children: [
          { id: '1.1.1', label: t('Invoice'), fileType: 'pdf' },
          { id: '1.1.2', label: t('Meeting notes'), fileType: 'doc' },
          { id: '1.1.3', label: t('Tasks list'), fileType: 'doc' },
          { id: '1.1.4', label: t('Equipment'), fileType: 'pdf' },
          {
            id: '1.1.5',
            label: t('Data'),
            children: [
              { id: '1.1.5.1', label: t('Invoice'), fileType: 'pdf' },
              { id: '1.1.5.2', label: t('Meeting notes'), fileType: 'doc' },
              { id: '1.1.5.3', label: t('Tasks list'), fileType: 'doc' },
              { id: '1.1.5.4', label: t('Equipment'), fileType: 'pdf' },
              { id: '1.1.5.5', label: t('Video conference'), fileType: 'folder' },
            ],},
        ],
      },
      { id: '1.2', label: t('Personal'), fileType: 'folder' },
      { id: '1.3', label: t('Group photo'), fileType: 'image' },
    ],
  },
  {
    id: '2',
    label: t('PMO Reports'),
    fileType: 'pinned',
    children: [
      { id: '2.1', label: t('Learning materials'), fileType: 'folder' },
      { id: '2.2', label: t('News'), fileType: 'folder' },
      { id: '2.3', label: t('Forums'), fileType: 'folder' },
      { id: '2.4', label: t('Travel documents'), fileType: 'pdf' },
    ],
  },
  { id: '3', label: t('Minutes of Meetings'), fileType: 'folder' },
];

const StyledTreeItem = styled(TreeItem)(({ theme }) => ({
  position: 'relative',

  // Root level items styling
  '& .MuiTreeItem-content': {
    position: 'relative',
    padding: theme.spacing(0.5),
    borderRadius: theme.spacing(0.7),
    marginBottom: theme.spacing(0.5),
    marginTop: theme.spacing(0.5),

    '&:hover': {
      backgroundColor: theme.palette.action.hover
    },

    '&.Mui-selected': {
      color: theme.palette.common.white
    }
  },

  // Nested groups with vertical lines
  '& .MuiTreeItem-group': {
    marginLeft: 0,
    paddingLeft: 24,
    position: 'relative',

    // Vertical line for the group
    '&::before': {
      content: '""',
      position: 'absolute',
      left: 34,
      top: -10,
      bottom: -9,
      width: 1,
      backgroundColor: theme.palette.divider,
    }
  },

  // Horizontal lines for each child item
  '& .MuiTreeItem-group .MuiTreeItem-content::before': {
    content: '""',
    position: 'absolute',
    left: +11,
    top: '50%',
    width: 18,
    height: 0.5,
    backgroundColor: theme.palette.divider,
  },

  // Terminate vertical line at the last child - Level 1
  '& .MuiTreeItem-group > .MuiTreeItem-root:last-child::after': {
    content: '""',
    position: 'absolute',
    left: 34,
    top: '50%',
    bottom: 0,
    width: 1,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1,
  },

  // Ensure nested groups also have proper spacing and lines
  '& .MuiTreeItem-group .MuiTreeItem-group': {
    marginLeft: 0,
    paddingLeft: 24,

    '&::before': {
      left: 35,
      top: -10,
      bottom: -9,
    }
  },

  // Horizontal lines for deeply nested items
  '& .MuiTreeItem-group .MuiTreeItem-group .MuiTreeItem-content::before': {
    left: +12,
    height: 1,
  },

  // Terminate vertical line at the last child - Level 2
  '& .MuiTreeItem-group .MuiTreeItem-group > .MuiTreeItem-root:last-child::after': {
    content: '""',
    position: 'absolute',
    left: 35,
    top: '50%',
    bottom: 0,
    width: 1,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1,
  },

  // Terminate vertical line at the last child - Level 3
  '& .MuiTreeItem-group .MuiTreeItem-group .MuiTreeItem-group > .MuiTreeItem-root:last-child::after': {
    content: '""',
    position: 'absolute',
    left: 59,
    top: '50%',
    bottom: 0,
    width: 1,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1,
  },

  '& .MuiTreeItem-label': {
    fontWeight: 500
  }
}));

interface CustomTreeItemProps {
  node: TreeItemData;
  expanded: string[];
  onDelete?: (id: string) => void;
}

const CustomTreeItem: React.FC<CustomTreeItemProps> = ({ node, expanded, onDelete }) => {
  const isExpanded = expanded.includes(node.id);
  const getIconFromFileType = (fileType?: FileType) => {
    switch (fileType) {
      case 'image':
        return <ImageIcon />;
      case 'pdf':
        return <PictureAsPdfIcon />;
      case 'doc':
        return <ArticleIcon />;
      case 'video':
        return <VideoCameraBackIcon />;
      case 'folder':
        return <Icon icon='tabler:folder' color={DefaultPalette('light', 'default').primary.dark}/>;
      case 'pinned':
        return isExpanded
          ? <Icon icon='tabler:folder-open' color={DefaultPalette('light', 'default').primary.dark}/>
          : <Icon icon='tabler:folder' color={DefaultPalette('light', 'default').primary.dark}/> ;
      case 'trash':
        return <DeleteIcon />;
      default:
        return isExpanded
          ? <Icon icon='tabler:folder-open' color={DefaultPalette('light', 'default').primary.dark}/>
          : <Icon icon='tabler:folder' color={DefaultPalette('light', 'default').primary.dark}/> ;
    }
  };

  return (
    <StyledTreeItem
      key={node.id}
      nodeId={node.id}
      label={
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: 0.5,
          '&:hover .delete-icon': {
            opacity: 1
          }
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {getIconFromFileType(node.fileType)}
            <Typography variant="body2" sx={{ ml: 1 }}>
              {node.label}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {node.children && node.children.length > 0 && (
              <Box
                component="span"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  color: 'primary.main',
                  '&:hover': {
                    color: 'primary.main'
                  }
                }}
              >
                {isExpanded ?
                  <IndeterminateCheckBoxIcon fontSize="small" /> :
                  <AddBoxIcon fontSize="small" />
                }
              </Box>
            )}
            <DeleteIcon
              className="delete-icon"
              fontSize="small"
              sx={{
                cursor: 'pointer',
                opacity: 0,
                transition: 'opacity 0.2s ease',
                '&:hover': {
                  color: 'error.main'
                }
              }}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                if (onDelete) {
                  onDelete(node.id);
                }
              }}
            />
          </Box>
        </Box>
      }
    >
      {Array.isArray(node.children)
        ? node.children.map((childNode) => (
            <CustomTreeItem
              key={childNode.id}
              node={childNode}
              expanded={expanded}
              onDelete={onDelete}
            />
          ))
        : null}
    </StyledTreeItem>
  );
};

export default function FileExplorer() {
  const { t } = useTranslation()
  const [expanded, setExpanded] = React.useState<string[]>(['1', '1.1', '1.1.5']);

  const handleToggle = (_event: React.SyntheticEvent, nodeIds: string[]) => {
    setExpanded(nodeIds);
  };

  const handleDelete = (id: string) => {
    // Implement delete functionality here
    console.log('Delete node:', id);
  };

  const treeItems = getTreeItems(t);

  return (
    <TreeView
      expanded={expanded}
      onNodeToggle={handleToggle}
      defaultSelected={["1.1"]}
      sx={{
        height: 'fit-content',
        flexGrow: 1,
        maxWidth: 400,
        overflowY: 'auto'
      }}
    >
      {treeItems.map((item: TreeItemData) => (
        <CustomTreeItem
          key={item.id}
          node={item}
          expanded={expanded}
          onDelete={handleDelete}
        />
      ))}
    </TreeView>
  );
}
